package com.labslot.booking;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.time.Duration;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.CyclicBarrier;
import java.util.concurrent.ExecutionException;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.TimeoutException;
import java.util.function.Supplier;

import com.labslot.resource.Resource;
import com.labslot.resource.ResourceRepository;
import com.labslot.resource.ResourceType;
import com.labslot.user.Role;
import com.labslot.user.User;
import com.labslot.user.UserRepository;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.RepeatedTest;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;

/**
 * Not transactional: each thread uses its own connection and really commits to PostgreSQL. The rows are deleted
 * after each test.
 */
@SpringBootTest
class BookingConcurrencyTests {

	private final Instant base = Instant.now().plus(Duration.ofDays(30)).truncatedTo(ChronoUnit.HOURS);

	private final ExecutorService threads = Executors.newFixedThreadPool(6);

	@Autowired
	private BookingService service;

	@Autowired
	private ResourceRepository resources;

	@Autowired
	private UserRepository users;

	@Autowired
	private JdbcTemplate jdbc;

	@Autowired
	private PlatformTransactionManager transactionManager;

	private Resource resource;

	private User student;

	private User admin;

	@BeforeEach
	void setUp() {
		String run = UUID.randomUUID().toString();
		resource = resources.saveAndFlush(new Resource("Lab", null, ResourceType.LAB, "A", null, 1));
		student = users.saveAndFlush(new User("S", "s-" + run + "@example.invalid", "hash", Role.STUDENT));
		admin = users.saveAndFlush(new User("A", "a-" + run + "@example.invalid", "hash", Role.ADMIN));
	}

	@AfterEach
	void cleanUp() throws InterruptedException {
		threads.shutdown();
		assertThat(threads.awaitTermination(10, TimeUnit.SECONDS)).isTrue();
		jdbc.update("DELETE FROM bookings WHERE resource_id = ?", resource.getId());
		resources.deleteById(resource.getId());
		users.deleteAllById(List.of(student.getId(), admin.getId()));
	}

	private BookingRequest slot(int from, int to) {
		return new BookingRequest(resource.getId(), base.plus(Duration.ofHours(from)),
				base.plus(Duration.ofHours(to)), "Concurrency test");
	}

	private UUID pending(int from, int to) {
		return service.create(student.getId(), slot(from, to)).id();
	}

	/** Starts all actions at the same moment and returns how many succeeded; the rest must be conflicts. */
	private int race(List<Supplier<BookingResponse>> actions) throws Exception {
		CyclicBarrier start = new CyclicBarrier(actions.size());
		List<Future<BookingResponse>> results = new ArrayList<>();
		for (Supplier<BookingResponse> action : actions) {
			results.add(threads.submit(() -> {
				start.await(10, TimeUnit.SECONDS);
				return action.get();
			}));
		}
		int succeeded = 0;
		for (Future<BookingResponse> result : results) {
			try {
				result.get(20, TimeUnit.SECONDS);
				succeeded++;
			}
			catch (ExecutionException ex) {
				assertThat(ex.getCause()).isInstanceOf(BookingConflictException.class);
			}
		}
		return succeeded;
	}

	/** Holds the first action's transaction open and checks that the second one waits for it. */
	private Future<BookingResponse> whileUncommitted(Supplier<BookingResponse> first,
			Supplier<BookingResponse> second) {
		return new TransactionTemplate(transactionManager).execute(status -> {
			first.get();
			Future<BookingResponse> blocked = threads.submit(second::get);
			assertThatThrownBy(() -> blocked.get(1, TimeUnit.SECONDS)).isInstanceOf(TimeoutException.class);
			return blocked;
		});
	}

	private static void assertConflict(Future<BookingResponse> result) {
		assertThatThrownBy(() -> result.get(20, TimeUnit.SECONDS))
				.hasCauseInstanceOf(BookingConflictException.class);
	}

	private int overlappingApprovedPairs() {
		return jdbc.queryForObject("""
				SELECT count(*) FROM bookings a JOIN bookings b
				    ON a.resource_id = b.resource_id AND a.id < b.id
				    AND a.start_time < b.end_time AND b.start_time < a.end_time
				WHERE a.status = 'APPROVED' AND b.status = 'APPROVED' AND a.resource_id = ?
				""", Integer.class, resource.getId());
	}

	@Test
	void secondApprovalWaitsForTheFirstAndThenConflicts() {
		UUID first = pending(0, 2);
		UUID second = pending(1, 3);

		assertConflict(whileUncommitted(() -> service.approve(first, admin.getId()),
				() -> service.approve(second, admin.getId())));
		assertThat(overlappingApprovedPairs()).isZero();
	}

	@Test
	void creationWaitsForAnApprovalAndThenConflicts() {
		UUID first = pending(0, 2);

		assertConflict(whileUncommitted(() -> service.approve(first, admin.getId()),
				() -> service.create(student.getId(), slot(1, 3))));
	}

	@Test
	void approvalWaitsForACancellationAndThenSeesIt() {
		UUID id = pending(0, 2);

		assertConflict(whileUncommitted(() -> service.cancel(id, student.getId()),
				() -> service.approve(id, admin.getId())));
		assertThat(service.get(id).status()).isEqualTo(BookingStatus.CANCELLED);
	}

	@RepeatedTest(5)
	void simultaneousApprovalsOfOverlappingBookingsApproveOnlyOne() throws Exception {
		List<Supplier<BookingResponse>> approvals = new ArrayList<>();
		for (int i = 0; i < 6; i++) {
			UUID id = pending(i, i + 6);
			approvals.add(() -> service.approve(id, admin.getId()));
		}

		assertThat(race(approvals)).isOne();
		assertThat(overlappingApprovedPairs()).isZero();
	}

	@RepeatedTest(5)
	void simultaneousCreationAndApprovalNeverOverlapApprovedBookings() throws Exception {
		UUID first = pending(0, 2);
		UUID second = pending(1, 3);
		List<Supplier<BookingResponse>> actions = List.of(
				() -> service.approve(first, admin.getId()),
				() -> service.approve(second, admin.getId()),
				() -> service.create(student.getId(), slot(0, 3)),
				() -> service.create(student.getId(), slot(1, 2)));

		assertThat(race(actions)).isBetween(1, 3);
		assertThat(overlappingApprovedPairs()).isZero();
		assertThat(jdbc.queryForObject("SELECT count(*) FROM bookings WHERE resource_id = ? AND status = 'APPROVED'",
				Integer.class, resource.getId())).isOne();
	}
}
