package com.labslot.booking;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.inOrder;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import java.time.Duration;
import java.time.Instant;
import java.util.Optional;
import java.util.UUID;

import com.labslot.resource.Resource;
import com.labslot.resource.ResourceNotFoundException;
import com.labslot.resource.ResourceRepository;
import com.labslot.resource.ResourceStatus;
import com.labslot.resource.ResourceType;
import com.labslot.user.User;
import com.labslot.user.UserRepository;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.EnumSource;
import org.mockito.InOrder;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.web.server.ResponseStatusException;

class BookingServiceTests {

	private static final Instant SOON = Instant.now().plus(Duration.ofDays(1));

	private static final Instant PAST = Instant.now().minus(Duration.ofDays(1));

	private final BookingRepository bookings = mock(BookingRepository.class);

	private final ResourceRepository resources = mock(ResourceRepository.class);

	private final UserRepository users = mock(UserRepository.class);

	private final BookingService service = new BookingService(bookings, resources, users);

	private final UUID resourceId = UUID.randomUUID();

	private final UUID bookingId = UUID.randomUUID();

	private final Resource resource = new Resource("Lab", null, ResourceType.LAB, "A", null, 1);

	private final User owner = mock(User.class);

	private Booking stored(Instant start) {
		when(owner.getId()).thenReturn(1L);
		Booking booking = new Booking("BK-000001", owner, resource, start, start.plusSeconds(3600), "Experiment");
		when(bookings.findResourceId(bookingId)).thenReturn(Optional.of(resourceId));
		when(resources.findByIdForUpdate(resourceId)).thenReturn(Optional.of(resource));
		when(bookings.findById(bookingId)).thenReturn(Optional.of(booking));
		return booking;
	}

	private BookingRequest request() {
		return new BookingRequest(resourceId, SOON, SOON.plusSeconds(3600), "Experiment");
	}

	@Test
	void createsAPendingBookingWithAReference() {
		when(resources.findByIdForUpdate(resourceId)).thenReturn(Optional.of(resource));
		when(users.getReferenceById(1L)).thenReturn(owner);
		when(bookings.nextReferenceNumber()).thenReturn(42L);
		when(bookings.saveAndFlush(any())).thenAnswer(call -> call.getArgument(0));

		BookingResponse response = service.create(1L, request());

		assertThat(response.reference()).isEqualTo("BK-000042");
		assertThat(response.status()).isEqualTo(BookingStatus.PENDING);
	}

	@Test
	void refusesMissingOrInactiveResource() {
		assertThatThrownBy(() -> service.create(1L, request())).isInstanceOf(ResourceNotFoundException.class);
		resource.setStatus(ResourceStatus.INACTIVE);
		when(resources.findByIdForUpdate(resourceId)).thenReturn(Optional.of(resource));
		assertThatThrownBy(() -> service.create(1L, request())).isInstanceOf(ResourceNotFoundException.class);
		verify(bookings, never()).saveAndFlush(any());
	}

	@Test
	void locksTheResourceBeforeLoadingTheBooking() {
		stored(SOON);

		service.approve(bookingId, 2L);

		InOrder order = inOrder(resources, bookings);
		order.verify(resources).findByIdForUpdate(resourceId);
		order.verify(bookings).findById(bookingId);
		order.verify(bookings).flush();
	}

	@ParameterizedTest
	@EnumSource(value = BookingStatus.class, names = "PENDING", mode = EnumSource.Mode.EXCLUDE)
	void onlyPendingBookingsAreReviewed(BookingStatus status) {
		Booking booking = stored(SOON);
		switch (status) {
			case APPROVED -> booking.approve(owner, PAST);
			case REJECTED -> booking.reject(owner, PAST, "No reason");
			case CANCELLED -> booking.cancel();
			default -> booking.complete();
		}

		assertThatThrownBy(() -> service.approve(bookingId, 2L)).isInstanceOf(BookingConflictException.class);
		assertThatThrownBy(() -> service.reject(bookingId, 2L, "Not now"))
				.isInstanceOf(BookingConflictException.class);
	}

	@Test
	void startedBookingsCannotBeApprovedOrCancelledOnceApproved() {
		Booking booking = stored(PAST);

		assertThatThrownBy(() -> service.approve(bookingId, 2L)).isInstanceOf(BookingConflictException.class);
		booking.approve(owner, PAST);
		assertThatThrownBy(() -> service.cancel(bookingId, 1L)).isInstanceOf(BookingConflictException.class);
		assertThat(service.complete(bookingId).status()).isEqualTo(BookingStatus.COMPLETED);
	}

	@Test
	void completionNeedsAnEndedApprovedBooking() {
		Booking booking = stored(SOON);

		assertThatThrownBy(() -> service.complete(bookingId)).isInstanceOf(BookingConflictException.class);
		booking.approve(owner, PAST);
		assertThatThrownBy(() -> service.complete(bookingId)).isInstanceOf(BookingConflictException.class);
	}

	@Test
	void anotherUsersBookingLooksMissing() {
		stored(SOON);

		assertThatThrownBy(() -> service.getOwn(bookingId, 9L)).isInstanceOf(BookingNotFoundException.class);
		assertThatThrownBy(() -> service.cancel(bookingId, 9L)).isInstanceOf(BookingNotFoundException.class);
		verify(bookings, never()).flush();
	}

	@Test
	void rejectsBadSortAndDateRangeBeforeQuerying() {
		assertThatThrownBy(() -> service.search(1L, null, null, null, null, PageRequest.of(0, 5, Sort.by("user"))))
				.isInstanceOf(ResponseStatusException.class);
		assertThatThrownBy(() -> service.search(1L, null, null, SOON, SOON, PageRequest.of(0, 5)))
				.isInstanceOf(ResponseStatusException.class);
		assertThatThrownBy(() -> service.search(1L, null, null, Instant.MIN, null, PageRequest.of(0, 5)))
				.isInstanceOf(ResponseStatusException.class);
		verifyNoInteractions(bookings);
	}
}
