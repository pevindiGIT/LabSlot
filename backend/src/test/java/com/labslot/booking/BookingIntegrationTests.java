package com.labslot.booking;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.time.Duration;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import com.jayway.jsonpath.JsonPath;
import com.labslot.resource.Resource;
import com.labslot.resource.ResourceRepository;
import com.labslot.resource.ResourceStatus;
import com.labslot.resource.ResourceType;
import com.labslot.security.JwtService;
import com.labslot.user.Role;
import com.labslot.user.User;
import com.labslot.user.UserRepository;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.params.provider.EnumSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.assertj.MockMvcTester;
import org.springframework.test.web.servlet.assertj.MvcTestResult;
import org.springframework.transaction.annotation.Transactional;

/** Runs against the configured database; every test is rolled back. */
@SpringBootTest
@AutoConfigureMockMvc
@Transactional
class BookingIntegrationTests {

	private static final String ADMIN_URI = "/api/admin/bookings";

	/** A whole hour, about a month ahead. */
	private final Instant base = Instant.now().plus(Duration.ofDays(30)).truncatedTo(ChronoUnit.HOURS);

	@Autowired
	private MockMvcTester mvc;

	@Autowired
	private JwtService jwtService;

	@Autowired
	private UserRepository users;

	@Autowired
	private ResourceRepository resources;

	@Autowired
	private BookingRepository bookings;

	@Autowired
	private JdbcTemplate jdbc;

	private Resource resource;

	private User student;

	private String studentToken;

	private String adminToken;

	private User admin;

	@BeforeEach
	void setUp() {
		resource = resources.saveAndFlush(new Resource("Lab", null, ResourceType.LAB, "A", null, 1));
		student = user("student", Role.STUDENT);
		studentToken = jwtService.generateToken(student);
		admin = user("admin", Role.ADMIN);
		adminToken = jwtService.generateToken(admin);
	}

	private User user(String name, Role role) {
		return users.saveAndFlush(new User(name, "booking-" + name + "@example.invalid", "hash", role));
	}

	private MvcTestResult call(HttpMethod method, String uri, String token, String body) {
		var request = mvc.method(method).uri(uri);
		if (token != null) {
			request.header("Authorization", "Bearer " + token);
		}
		if (body != null) {
			request.contentType(MediaType.APPLICATION_JSON).content(body);
		}
		return request.exchange();
	}

	private String body(UUID resourceId, Instant start, Instant end, String purpose) {
		return """
				{"resourceId":"%s","startTime":"%s","endTime":"%s","purpose":"%s","userId":%d}
				""".formatted(resourceId, start, end, purpose, admin.getId());
	}

	/** Books [base + from hours, base + to hours). */
	private MvcTestResult book(String token, int from, int to) {
		return call(HttpMethod.POST, "/api/bookings", token,
				body(resource.getId(), hour(from), hour(to), "Titration practice"));
	}

	private Instant hour(int offset) {
		return base.plus(Duration.ofHours(offset));
	}

	private String booked(int from, int to) throws Exception {
		MvcTestResult result = book(studentToken, from, to);
		assertThat(result).hasStatus(201);
		return JsonPath.read(result.getResponse().getContentAsString(), "$.id");
	}

	private MvcTestResult approve(String id) {
		return call(HttpMethod.PATCH, ADMIN_URI + "/" + id + "/approve", adminToken, null);
	}

	private MvcTestResult reject(String id, String reason) {
		return call(HttpMethod.PATCH, ADMIN_URI + "/" + id + "/reject", adminToken,
				"{\"reason\":\"%s\"}".formatted(reason));
	}

	private MvcTestResult complete(String id) {
		return call(HttpMethod.PATCH, ADMIN_URI + "/" + id + "/complete", adminToken, null);
	}

	private MvcTestResult cancel(String id) {
		return call(HttpMethod.PATCH, "/api/bookings/" + id + "/cancel", studentToken, null);
	}

	private static List<String> ids(MvcTestResult result) throws Exception {
		assertThat(result).hasStatusOk();
		return JsonPath.read(result.getResponse().getContentAsString(), "$.content[*].id");
	}

	/** Inserts a booking that has already happened, which the API does not allow. */
	private String past(BookingStatus status) {
		Instant start = Instant.now().minus(Duration.ofHours(3));
		Booking booking = new Booking("T-" + UUID.randomUUID().toString().substring(0, 8), student, resource, start,
				start.plus(Duration.ofHours(1)), "Past practice");
		if (status == BookingStatus.APPROVED) {
			booking.approve(admin, start);
		}
		return bookings.saveAndFlush(booking).getId().toString();
	}

	@ParameterizedTest
	@EnumSource(value = Role.class, names = { "STUDENT", "LECTURER" })
	void studentsAndLecturersBookForThemselves(Role role) {
		User booker = user("booker", role);

		MvcTestResult result = book(jwtService.generateToken(booker), 0, 1);

		assertThat(result).hasStatus(201).containsHeader("Location");
		assertThat(result).bodyJson().extractingPath("$.status").isEqualTo("PENDING");
		assertThat(result).bodyJson().extractingPath("$.reference").asString().matches("BK-\\d{6,}");
		// The userId in the body is ignored.
		assertThat(result).bodyJson().extractingPath("$.userId").isEqualTo(booker.getId().intValue());
	}

	@Test
	void adminCannotCreateABooking() {
		assertThat(book(adminToken, 0, 1)).hasStatus(403);
	}

	@Test
	void missingOrInactiveResourceIsNotFound() {
		assertThat(call(HttpMethod.POST, "/api/bookings", studentToken,
				body(UUID.randomUUID(), hour(0), hour(1), "Practice"))).hasStatus(404);
		resource.setStatus(ResourceStatus.INACTIVE);
		resources.flush();
		assertThat(book(studentToken, 0, 1)).hasStatus(404);
	}

	@ParameterizedTest
	@CsvSource(delimiter = '|', textBlock = """
			resourceId   | {"startTime":"2999-01-01T10:00:00Z","endTime":"2999-01-01T11:00:00Z","purpose":"Practice"}
			startTime    | {"endTime":"2999-01-01T11:00:00Z","purpose":"Practice"}
			startTime    | {"startTime":"2000-01-01T10:00:00Z","endTime":"2999-01-01T11:00:00Z","purpose":"Practice"}
			endTime      | {"startTime":"2999-01-01T10:00:00Z","purpose":"Practice"}
			endAfterStart | {"startTime":"2999-01-01T10:00:00Z","endTime":"2999-01-01T10:00:00Z","purpose":"Practice"}
			endAfterStart | {"startTime":"2999-01-01T10:00:00Z","endTime":"2999-01-01T09:00:00Z","purpose":"Practice"}
			endAfterStart | {"startTime":"2999-01-01T10:00:00Z","endTime":"2999-01-01T10:00:00.0000001Z"}
			endWithinRange | {"startTime":"2999-01-01T10:00:00Z","endTime":"+100000-01-01T00:00:00Z"}
			purpose      | {"purpose":"    "}
			purpose      | {"purpose":"abc"}
			""")
	void invalidRequestIsBadRequestAndNamed(String field, String json) {
		assertThat(call(HttpMethod.POST, "/api/bookings", studentToken, json)).hasStatus(400)
				.bodyJson().hasPath("$.errors." + field);
	}

	@Test
	void overlongPurposeAndUnreadableTimeAreBadRequests() {
		assertThat(call(HttpMethod.POST, "/api/bookings", studentToken,
				body(resource.getId(), hour(0), hour(1), "x".repeat(501)))).hasStatus(400);
		assertThat(call(HttpMethod.POST, "/api/bookings", studentToken, "{\"startTime\":\"tomorrow\"}"))
				.hasStatus(400);
	}

	@Test
	void approvalRecordsTheReviewerAndBlocksOverlaps() throws Exception {
		String first = booked(2, 4);
		String overlapping = booked(3, 5);

		MvcTestResult result = approve(first);

		assertThat(result).hasStatusOk().bodyJson().extractingPath("$.status").isEqualTo("APPROVED");
		assertThat(result).bodyJson().extractingPath("$.reviewedBy").isEqualTo(admin.getId().intValue());
		assertThat(result).bodyJson().hasPath("$.reviewedAt");
		assertThat(approve(overlapping)).hasStatus(409);
		// Same, containing, contained and either partial overlap.
		for (int[] slot : new int[][] { { 2, 4 }, { 1, 5 }, { 1, 3 }, { 3, 5 } }) {
			assertThat(book(studentToken, slot[0], slot[1])).hasStatus(409);
		}
		assertThat(call(HttpMethod.POST, "/api/bookings", studentToken,
				body(resource.getId(), hour(3), hour(3).plusSeconds(60), "Practice"))).hasStatus(409);
	}

	@Test
	void adjacentBookingsAndOtherResourcesDoNotConflict() throws Exception {
		assertThat(approve(booked(2, 4))).hasStatusOk();

		assertThat(approve(booked(4, 5))).hasStatusOk();
		assertThat(approve(booked(1, 2))).hasStatusOk();
		resource = resources.saveAndFlush(new Resource("Other", null, ResourceType.LAB, "A", null, 1));
		assertThat(approve(booked(2, 4))).hasStatusOk();
	}

	@Test
	void rejectedCancelledAndCompletedBookingsDoNotBlock() throws Exception {
		assertThat(reject(booked(0, 1), "Lab closed")).hasStatusOk();
		String cancelled = booked(0, 1);
		assertThat(approve(cancelled)).hasStatusOk();
		assertThat(cancel(cancelled)).hasStatusOk().bodyJson().extractingPath("$.status").isEqualTo("CANCELLED");
		assertThat(complete(past(BookingStatus.APPROVED))).hasStatusOk();

		assertThat(approve(booked(0, 1))).hasStatusOk();
		assertThat(bookings.existsByResourceIdAndStatusAndStartTimeLessThanAndEndTimeGreaterThan(resource.getId(),
				BookingStatus.APPROVED, Instant.now(), Instant.now().minus(Duration.ofDays(1)))).isFalse();
	}

	@Test
	void rejectionNeedsAMeaningfulReason() throws Exception {
		String id = booked(0, 1);

		assertThat(reject(id, "  ")).hasStatus(400).bodyJson().hasPath("$.errors.reason");
		assertThat(reject(id, "no")).hasStatus(400);
		assertThat(reject(id, "x".repeat(501))).hasStatus(400);
		MvcTestResult result = reject(id, "Lab closed for repairs");
		assertThat(result).hasStatusOk().bodyJson().extractingPath("$.rejectionReason")
				.isEqualTo("Lab closed for repairs");
		assertThat(result).bodyJson().extractingPath("$.status").isEqualTo("REJECTED");
	}

	@ParameterizedTest
	@CsvSource({ "REJECTED", "CANCELLED", "COMPLETED" })
	void finishedBookingsAllowNoFurtherAction(BookingStatus status) throws Exception {
		String id = status == BookingStatus.COMPLETED ? past(BookingStatus.APPROVED) : booked(0, 1);
		assertThat(switch (status) {
			case REJECTED -> reject(id, "Lab closed");
			case CANCELLED -> cancel(id);
			default -> complete(id);
		}).hasStatusOk();

		assertThat(approve(id)).hasStatus(409);
		assertThat(reject(id, "Lab closed")).hasStatus(409);
		assertThat(cancel(id)).hasStatus(409);
		assertThat(complete(id)).hasStatus(409);
	}

	@Test
	void timeRulesForCompletionApprovalAndCancellation() throws Exception {
		String upcoming = booked(0, 1);
		assertThat(complete(upcoming)).hasStatus(409);
		assertThat(approve(upcoming)).hasStatusOk();
		assertThat(complete(upcoming)).hasStatus(409);
		assertThat(approve(past(BookingStatus.PENDING))).hasStatus(409);
		assertThat(cancel(past(BookingStatus.APPROVED))).hasStatus(409);
		assertThat(cancel(past(BookingStatus.PENDING))).hasStatusOk();
	}

	@Test
	void approvalNeedsAnActiveResource() throws Exception {
		String id = booked(0, 1);
		resource.setStatus(ResourceStatus.INACTIVE);
		resources.flush();

		assertThat(approve(id)).hasStatus(409);
	}

	@Test
	void usersSeeAndCancelOnlyTheirOwnBookings() throws Exception {
		String id = booked(0, 1);
		String other = jwtService.generateToken(user("other", Role.LECTURER));

		assertThat(ids(call(HttpMethod.GET, "/api/bookings/my", studentToken, null))).containsExactly(id);
		assertThat(ids(call(HttpMethod.GET, "/api/bookings/my?userId=" + student.getId(), other, null))).isEmpty();
		assertThat(call(HttpMethod.GET, "/api/bookings/" + id, studentToken, null)).hasStatusOk();
		assertThat(call(HttpMethod.GET, "/api/bookings/" + id, other, null)).hasStatus(404);
		assertThat(call(HttpMethod.PATCH, "/api/bookings/" + id + "/cancel", other, null)).hasStatus(404);
		assertThat(call(HttpMethod.GET, ADMIN_URI + "/" + id, adminToken, null)).hasStatusOk();
		assertThat(call(HttpMethod.GET, "/api/bookings/" + UUID.randomUUID(), studentToken, null)).hasStatus(404);
		assertThat(approve(UUID.randomUUID().toString())).hasStatus(404);
	}

	@Test
	void historyFiltersSortsAndPages() throws Exception {
		String early = booked(0, 1);
		String middle = booked(2, 3);
		String late = booked(4, 5);
		assertThat(approve(middle)).hasStatusOk();
		String mine = "/api/bookings/my";
		String admins = ADMIN_URI + "?resourceId=" + resource.getId();

		assertThat(ids(call(HttpMethod.GET, mine, studentToken, null))).containsExactly(late, middle, early);
		assertThat(ids(call(HttpMethod.GET, mine + "?sort=startTime,asc", studentToken, null)))
				.containsExactly(early, middle, late);
		assertThat(ids(call(HttpMethod.GET, mine + "?status=APPROVED", studentToken, null))).containsExactly(middle);
		// Ranges are half-open: a booking ending at 'from' or starting at 'to' is outside.
		assertThat(ids(call(HttpMethod.GET, mine + "?from=" + hour(1) + "&to=" + hour(4), studentToken, null)))
				.containsExactly(middle);
		MvcTestResult second = call(HttpMethod.GET, mine + "?size=2&page=1", studentToken, null);
		assertThat(ids(second)).containsExactly(early);
		assertThat(second).bodyJson().extractingPath("$.totalElements").isEqualTo(3);
		assertThat(second).bodyJson().extractingPath("$.totalPages").isEqualTo(2);

		assertThat(ids(call(HttpMethod.GET, admins, adminToken, null))).hasSize(3);
		assertThat(ids(call(HttpMethod.GET, admins + "&status=PENDING", adminToken, null)))
				.containsExactly(late, early);
		assertThat(ids(call(HttpMethod.GET, admins + "&userId=" + admin.getId(), adminToken, null))).isEmpty();
		assertThat(ids(call(HttpMethod.GET, admins + "&userId=" + student.getId() + "&from=" + hour(3), adminToken,
				null))).containsExactly(late);
	}

	@ParameterizedTest
	@CsvSource({ "sort=user.password", "status=DONE", "from=yesterday", "page=2147483647",
			"from=2999-01-02T00:00:00Z&to=2999-01-01T00:00:00Z" })
	void badHistoryQueryIsBadRequest(String query) {
		assertThat(call(HttpMethod.GET, "/api/bookings/my?" + query, studentToken, null)).hasStatus(400);
	}

	@ParameterizedTest
	@EnumSource(value = Role.class, names = { "STUDENT", "LECTURER" })
	void adminEndpointsAreForbiddenToOthers(Role role) throws Exception {
		String token = jwtService.generateToken(user("outsider", role));
		String one = ADMIN_URI + "/" + booked(0, 1);

		assertThat(call(HttpMethod.GET, ADMIN_URI, token, null)).hasStatus(403);
		assertThat(call(HttpMethod.GET, one, token, null)).hasStatus(403);
		assertThat(call(HttpMethod.PATCH, one + "/approve", token, null)).hasStatus(403);
		assertThat(call(HttpMethod.PATCH, one + "/reject", token, "{\"reason\":\"Because\"}")).hasStatus(403);
		assertThat(call(HttpMethod.PATCH, one + "/complete", token, null)).hasStatus(403);
	}

	@Test
	void everyEndpointNeedsAToken() {
		String one = "/" + UUID.randomUUID();

		for (String token : new String[] { null, "garbage" }) {
			assertThat(call(HttpMethod.POST, "/api/bookings", token, "{}")).hasStatus(401);
			assertThat(call(HttpMethod.GET, "/api/bookings/my", token, null)).hasStatus(401);
			assertThat(call(HttpMethod.GET, "/api/bookings" + one, token, null)).hasStatus(401);
			assertThat(call(HttpMethod.PATCH, "/api/bookings" + one + "/cancel", token, null)).hasStatus(401);
			assertThat(call(HttpMethod.GET, ADMIN_URI, token, null)).hasStatus(401);
			assertThat(call(HttpMethod.GET, ADMIN_URI + one, token, null)).hasStatus(401);
			for (String action : new String[] { "/approve", "/reject", "/complete" }) {
				assertThat(call(HttpMethod.PATCH, ADMIN_URI + one + action, token, null)).hasStatus(401);
			}
		}
	}

	private MvcTestResult availability(String token, UUID resourceId, Instant from, Instant to) {
		return call(HttpMethod.GET, "/api/availability?from=" + from + "&to=" + to
				+ (resourceId == null ? "" : "&resourceId=" + resourceId), token, null);
	}

	@Test
	void availabilityShowsOnlyApprovedIntervalsAndNothingPrivate() throws Exception {
		assertThat(approve(booked(2, 4))).hasStatusOk();
		booked(5, 6);
		assertThat(reject(booked(7, 8), "Lab closed")).hasStatusOk();
		String other = jwtService.generateToken(user("viewer", Role.LECTURER));

		MvcTestResult result = availability(other, resource.getId(), hour(0), hour(10));

		assertThat(result).hasStatusOk();
		List<Map<String, Object>> slots = JsonPath.read(result.getResponse().getContentAsString(), "$");
		assertThat(slots).singleElement().satisfies(slot -> assertThat(slot)
				.containsOnlyKeys("resourceId", "startTime", "endTime")
				.containsEntry("startTime", hour(2).toString()));
		// Half-open: a range that only touches the booking does not include it.
		assertThat(availability(other, resource.getId(), hour(4), hour(10))).bodyText().isEqualTo("[]");
		assertThat(availability(other, resource.getId(), hour(0), hour(2))).bodyText().isEqualTo("[]");
		assertThat(availability(other, null, hour(0), hour(10))).bodyText()
				.contains(resource.getId().toString());
	}

	@Test
	void availabilityHidesInactiveResourcesFromAllButAdmins() throws Exception {
		assertThat(approve(booked(2, 4))).hasStatusOk();
		resource.setStatus(ResourceStatus.INACTIVE);
		resources.flush();

		assertThat(availability(studentToken, resource.getId(), hour(0), hour(10))).hasStatus(404);
		assertThat(availability(studentToken, null, hour(0), hour(10))).bodyText()
				.doesNotContain(resource.getId().toString());
		assertThat(availability(adminToken, resource.getId(), hour(0), hour(10))).bodyText()
				.contains(resource.getId().toString());
	}

	@Test
	void availabilityNeedsATokenAndASensibleRange() {
		assertThat(availability(null, null, hour(0), hour(1))).hasStatus(401);
		assertThat(availability(studentToken, UUID.randomUUID(), hour(0), hour(1))).hasStatus(404);
		assertThat(availability(studentToken, null, hour(1), hour(1))).hasStatus(400);
		assertThat(availability(studentToken, null, hour(0), hour(24 * 31 + 1))).hasStatus(400);
		assertThat(call(HttpMethod.GET, "/api/availability", studentToken, null)).hasStatus(400);
	}

	@Test
	void databaseRejectsAnEndBeforeTheStart() {
		assertThat(jdbc.queryForObject("SELECT success FROM flyway_schema_history WHERE version = '3'",
				Boolean.class)).isTrue();
		assertThatThrownBy(() -> jdbc.update("""
				INSERT INTO bookings (id, reference, user_id, resource_id, start_time, end_time, purpose, status,
				    created_at, updated_at)
				VALUES (gen_random_uuid(), 'T-bad', ?, ?, now(), now(), 'x', 'PENDING', now(), now())
				""", student.getId(), resource.getId()))
				.isInstanceOf(DataIntegrityViolationException.class)
				.hasMessageContaining("bookings_time_check");
	}
}
