package com.labslot.booking;

import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Set;
import java.util.UUID;

import com.labslot.common.PageRequests;
import com.labslot.resource.Resource;
import com.labslot.resource.ResourceNotFoundException;
import com.labslot.resource.ResourceRepository;
import com.labslot.resource.ResourceStatus;
import com.labslot.user.UserRepository;

import jakarta.persistence.criteria.Predicate;

import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

/**
 * Every write locks the booking's resource row before it reads any booking, so writes for one resource run one
 * at a time. Writes need READ COMMITTED: each query after the lock must see what the previous holder committed.
 */
@Service
@Transactional(readOnly = true)
public class BookingService {

	private static final Set<String> SORTABLE = Set.of("startTime", "endTime", "createdAt", "updatedAt", "status",
			"reference");

	private static final Instant EARLIEST_FILTER = Instant.parse("0001-01-01T00:00:00Z");

	private static final Instant LATEST_FILTER = Instant.parse("9999-12-31T00:00:00Z");

	private static final Duration LONGEST_AVAILABILITY_RANGE = Duration.ofDays(31);

	private final BookingRepository bookings;

	private final ResourceRepository resources;

	private final UserRepository users;

	public BookingService(BookingRepository bookings, ResourceRepository resources, UserRepository users) {
		this.bookings = bookings;
		this.resources = resources;
		this.users = users;
	}

	/** The user id must come from the authenticated principal. */
	@Transactional(isolation = Isolation.READ_COMMITTED)
	public BookingResponse create(Long userId, BookingRequest request) {
		Resource resource = resources.findByIdForUpdate(request.resourceId())
				.filter(found -> found.getStatus() == ResourceStatus.ACTIVE)
				.orElseThrow(ResourceNotFoundException::new);
		requireFree(resource.getId(), request.startTime(), request.endTime());
		Booking booking = new Booking("BK-%06d".formatted(bookings.nextReferenceNumber()),
				users.getReferenceById(userId), resource, request.startTime(), request.endTime(), request.purpose());
		return BookingResponse.from(bookings.saveAndFlush(booking));
	}

	@Transactional(isolation = Isolation.READ_COMMITTED)
	public BookingResponse approve(UUID bookingId, Long adminId) {
		Booking booking = lock(bookingId);
		require(booking.getStatus() == BookingStatus.PENDING, "Only a PENDING booking can be approved");
		require(booking.getStartTime().isAfter(Instant.now()), "The booking's start time has passed");
		require(booking.getResource().getStatus() == ResourceStatus.ACTIVE, "The resource is not active");
		requireFree(booking.getResource().getId(), booking.getStartTime(), booking.getEndTime());
		booking.approve(users.getReferenceById(adminId), Instant.now());
		return flushed(booking);
	}

	@Transactional(isolation = Isolation.READ_COMMITTED)
	public BookingResponse reject(UUID bookingId, Long adminId, String reason) {
		Booking booking = lock(bookingId);
		require(booking.getStatus() == BookingStatus.PENDING, "Only a PENDING booking can be rejected");
		booking.reject(users.getReferenceById(adminId), Instant.now(), reason);
		return flushed(booking);
	}

	@Transactional(isolation = Isolation.READ_COMMITTED)
	public BookingResponse complete(UUID bookingId) {
		Booking booking = lock(bookingId);
		require(booking.getStatus() == BookingStatus.APPROVED, "Only an APPROVED booking can be completed");
		require(!booking.getEndTime().isAfter(Instant.now()), "The booking has not ended yet");
		booking.complete();
		return flushed(booking);
	}

	/** A PENDING booking can always be cancelled, an APPROVED one only before it starts. */
	@Transactional(isolation = Isolation.READ_COMMITTED)
	public BookingResponse cancel(UUID bookingId, Long userId) {
		Booking booking = lock(bookingId);
		requireOwner(booking, userId);
		require(booking.getStatus() == BookingStatus.PENDING || booking.getStatus() == BookingStatus.APPROVED,
				"Only a PENDING or APPROVED booking can be cancelled");
		require(booking.getStatus() == BookingStatus.PENDING || booking.getStartTime().isAfter(Instant.now()),
				"An approved booking cannot be cancelled after it has started");
		booking.cancel();
		return flushed(booking);
	}

	public BookingResponse get(UUID bookingId) {
		return BookingResponse.from(find(bookingId));
	}

	public BookingResponse getOwn(UUID bookingId, Long userId) {
		Booking booking = find(bookingId);
		requireOwner(booking, userId);
		return BookingResponse.from(booking);
	}

	/** Only administrators see inactive resources; to others they are missing, as when browsing. */
	public List<AvailabilitySlot> availability(UUID resourceId, Instant from, Instant to, boolean admin) {
		checkRange(from, to);
		if (Duration.between(from, to).compareTo(LONGEST_AVAILABILITY_RANGE) > 0) {
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "The range can be at most 31 days");
		}
		if (resourceId != null) {
			resources.findById(resourceId)
					.filter(resource -> admin || resource.getStatus() == ResourceStatus.ACTIVE)
					.orElseThrow(ResourceNotFoundException::new);
		}
		return bookings.findApprovedSlots(resourceId, from, to, !admin);
	}

	/** Null filters are ignored. The date range selects bookings that overlap [from, to). */
	public BookingPage search(Long userId, UUID resourceId, BookingStatus status, Instant from, Instant to,
			Pageable pageable) {
		checkRange(from, to);
		Specification<Booking> filter = (root, query, cb) -> {
			List<Predicate> predicates = new ArrayList<>();
			if (userId != null) {
				predicates.add(cb.equal(root.get("user").get("id"), userId));
			}
			if (resourceId != null) {
				predicates.add(cb.equal(root.get("resource").get("id"), resourceId));
			}
			if (status != null) {
				predicates.add(cb.equal(root.get("status"), status));
			}
			if (from != null) {
				predicates.add(cb.greaterThan(root.<Instant>get("endTime"), from));
			}
			if (to != null) {
				predicates.add(cb.lessThan(root.<Instant>get("startTime"), to));
			}
			return cb.and(predicates.toArray(Predicate[]::new));
		};
		return BookingPage.from(bookings.findAll(filter, PageRequests.checked(pageable, SORTABLE)));
	}

	private static void checkRange(Instant from, Instant to) {
		for (Instant bound : new Instant[] { from, to }) {
			if (bound != null && (bound.isBefore(EARLIEST_FILTER) || bound.isAfter(LATEST_FILTER))) {
				throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Date is out of range");
			}
		}
		if (from != null && to != null && !to.isAfter(from)) {
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "'to' must be after 'from'");
		}
	}

	private Booking lock(UUID bookingId) {
		UUID resourceId = bookings.findResourceId(bookingId).orElseThrow(BookingNotFoundException::new);
		resources.findByIdForUpdate(resourceId).orElseThrow();
		return find(bookingId);
	}

	private Booking find(UUID bookingId) {
		return bookings.findById(bookingId).orElseThrow(BookingNotFoundException::new);
	}

	/** Another user's booking is reported as missing, so its existence is not revealed. */
	private static void requireOwner(Booking booking, Long userId) {
		if (!booking.getUser().getId().equals(userId)) {
			throw new BookingNotFoundException();
		}
	}

	private void requireFree(UUID resourceId, Instant start, Instant end) {
		require(!bookings.existsByResourceIdAndStatusAndStartTimeLessThanAndEndTimeGreaterThan(resourceId,
				BookingStatus.APPROVED, end, start), "The resource is already booked for this time");
	}

	private static void require(boolean allowed, String detail) {
		if (!allowed) {
			throw new BookingConflictException(detail);
		}
	}

	private BookingResponse flushed(Booking booking) {
		// Flushing first puts the new updatedAt in the response.
		bookings.flush();
		return BookingResponse.from(booking);
	}
}
