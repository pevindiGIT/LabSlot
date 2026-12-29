package com.labslot.booking;

import java.time.Instant;
import java.util.UUID;

import com.labslot.security.AuthenticatedUser;

import jakarta.validation.Valid;

import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/** ADMIN only: the security configuration guards /api/admin/**. */
@RestController
@RequestMapping("/api/admin/bookings")
public class AdminBookingController {

	private final BookingService bookings;

	public AdminBookingController(BookingService bookings) {
		this.bookings = bookings;
	}

	@GetMapping
	public BookingPage list(@RequestParam(required = false) Long userId,
			@RequestParam(required = false) UUID resourceId, @RequestParam(required = false) BookingStatus status,
			@RequestParam(required = false) Instant from, @RequestParam(required = false) Instant to,
			@PageableDefault(size = 20, sort = "startTime", direction = Sort.Direction.DESC) Pageable pageable) {
		return bookings.search(userId, resourceId, status, from, to, pageable);
	}

	@GetMapping("/{id}")
	public BookingResponse get(@PathVariable UUID id) {
		return bookings.get(id);
	}

	@PatchMapping("/{id}/approve")
	public BookingResponse approve(@AuthenticationPrincipal AuthenticatedUser admin, @PathVariable UUID id) {
		return bookings.approve(id, admin.id());
	}

	@PatchMapping("/{id}/reject")
	public BookingResponse reject(@AuthenticationPrincipal AuthenticatedUser admin, @PathVariable UUID id,
			@Valid @RequestBody RejectionRequest request) {
		return bookings.reject(id, admin.id(), request.reason());
	}

	@PatchMapping("/{id}/complete")
	public BookingResponse complete(@PathVariable UUID id) {
		return bookings.complete(id);
	}
}
