package com.labslot.booking;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;

public interface BookingRepository extends JpaRepository<Booking, UUID>, JpaSpecificationExecutor<Booking> {

	@Override
	@EntityGraph(attributePaths = { "user", "resource" })
	Page<Booking> findAll(Specification<Booking> filter, Pageable pageable);

	/** True if a booking in this status overlaps [start, end). Touching ends do not overlap. */
	boolean existsByResourceIdAndStatusAndStartTimeLessThanAndEndTimeGreaterThan(UUID resourceId,
			BookingStatus status, Instant end, Instant start);

	/** Reads only the id, so the booking itself is first loaded after its resource is locked. */
	@Query("select b.resource.id from Booking b where b.id = :bookingId")
	Optional<UUID> findResourceId(UUID bookingId);

	/** Approved intervals overlapping [from, to), of one resource or all, optionally of active resources only. */
	@Query("""
			select new com.labslot.booking.AvailabilitySlot(b.resource.id, b.startTime, b.endTime) from Booking b
			where b.status = com.labslot.booking.BookingStatus.APPROVED and b.startTime < :to and b.endTime > :from
			  and (:resourceId is null or b.resource.id = :resourceId)
			  and (:activeOnly = false or b.resource.status = com.labslot.resource.ResourceStatus.ACTIVE)
			order by b.startTime""")
	List<AvailabilitySlot> findApprovedSlots(UUID resourceId, Instant from, Instant to, boolean activeOnly);

	@Query(value = "select nextval('booking_reference_seq')", nativeQuery = true)
	long nextReferenceNumber();
}
