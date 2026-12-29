package com.labslot.booking;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

import com.labslot.security.AuthenticatedUser;
import com.labslot.user.Role;

import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/** When resources are taken, for any signed-in user. */
@RestController
@RequestMapping("/api/availability")
public class AvailabilityController {

	private final BookingService bookings;

	public AvailabilityController(BookingService bookings) {
		this.bookings = bookings;
	}

	@GetMapping
	public List<AvailabilitySlot> availability(@AuthenticationPrincipal AuthenticatedUser user,
			@RequestParam Instant from, @RequestParam Instant to, @RequestParam(required = false) UUID resourceId) {
		return bookings.availability(resourceId, from, to, user.role() == Role.ADMIN);
	}
}
