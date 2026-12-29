package com.labslot.booking;

import java.net.URI;
import java.time.Instant;
import java.util.UUID;

import com.labslot.security.AuthenticatedUser;

import jakarta.validation.Valid;

import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/** The signed-in user's own bookings. */
@RestController
@RequestMapping("/api/bookings")
public class BookingController {

	private final BookingService bookings;

	public BookingController(BookingService bookings) {
		this.bookings = bookings;
	}

	@PostMapping
	@PreAuthorize("hasAnyRole('STUDENT', 'LECTURER')")
	public ResponseEntity<BookingResponse> create(@AuthenticationPrincipal AuthenticatedUser user,
			@Valid @RequestBody BookingRequest request) {
		BookingResponse created = bookings.create(user.id(), request);
		return ResponseEntity.created(URI.create("/api/bookings/" + created.id())).body(created);
	}

	@GetMapping("/my")
	public BookingPage mine(@AuthenticationPrincipal AuthenticatedUser user,
			@RequestParam(required = false) BookingStatus status, @RequestParam(required = false) Instant from,
			@RequestParam(required = false) Instant to,
			@PageableDefault(size = 20, sort = "startTime", direction = Sort.Direction.DESC) Pageable pageable) {
		return bookings.search(user.id(), null, status, from, to, pageable);
	}

	@GetMapping("/{id}")
	public BookingResponse get(@AuthenticationPrincipal AuthenticatedUser user, @PathVariable UUID id) {
		return bookings.getOwn(id, user.id());
	}

	@PatchMapping("/{id}/cancel")
	public BookingResponse cancel(@AuthenticationPrincipal AuthenticatedUser user, @PathVariable UUID id) {
		return bookings.cancel(id, user.id());
	}
}
