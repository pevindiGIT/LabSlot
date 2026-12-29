package com.labslot.booking;

import java.time.Instant;
import java.util.UUID;

public record BookingResponse(UUID id, String reference, UUID resourceId, String resourceName, Long userId,
		String userName, Instant startTime, Instant endTime, String purpose, BookingStatus status, Long reviewedBy,
		Instant reviewedAt, String rejectionReason, Instant createdAt, Instant updatedAt) {

	static BookingResponse from(Booking booking) {
		return new BookingResponse(booking.getId(), booking.getReference(), booking.getResource().getId(),
				booking.getResource().getName(), booking.getUser().getId(), booking.getUser().getFullName(),
				booking.getStartTime(), booking.getEndTime(), booking.getPurpose(), booking.getStatus(),
				booking.getReviewedBy() == null ? null : booking.getReviewedBy().getId(), booking.getReviewedAt(),
				booking.getRejectionReason(), booking.getCreatedAt(), booking.getUpdatedAt());
	}
}
