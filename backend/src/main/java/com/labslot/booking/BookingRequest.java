package com.labslot.booking;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.UUID;

import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.Future;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/** The booking owner is never part of the request. */
public record BookingRequest(
		@NotNull UUID resourceId,
		@NotNull @Future Instant startTime,
		@NotNull Instant endTime,
		@NotBlank @Size(min = 5, max = 500) @Pattern(regexp = "[^\\x00]*", message = "contains an invalid character")
		String purpose) {

	/** Later times would overflow the database timestamp. */
	private static final Instant LATEST = Instant.parse("9999-12-31T00:00:00Z");

	public BookingRequest {
		// The database keeps microseconds, so compare what will actually be stored.
		startTime = startTime == null ? null : startTime.truncatedTo(ChronoUnit.MICROS);
		endTime = endTime == null ? null : endTime.truncatedTo(ChronoUnit.MICROS);
		purpose = purpose == null ? null : purpose.strip();
	}

	@AssertTrue(message = "endTime must be after startTime")
	public boolean isEndAfterStart() {
		return startTime == null || endTime == null || endTime.isAfter(startTime);
	}

	@AssertTrue(message = "endTime is too far in the future")
	public boolean isEndWithinRange() {
		return endTime == null || endTime.isBefore(LATEST);
	}
}
