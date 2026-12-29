package com.labslot.booking;

import java.time.Instant;
import java.util.UUID;

/** A booked interval. Deliberately carries nothing about who booked it or why. */
public record AvailabilitySlot(UUID resourceId, Instant startTime, Instant endTime) {
}
