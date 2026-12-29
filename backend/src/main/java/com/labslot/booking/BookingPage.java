package com.labslot.booking;

import java.util.List;

import org.springframework.data.domain.Page;

public record BookingPage(List<BookingResponse> content, int page, int size, long totalElements, int totalPages) {

	static BookingPage from(Page<Booking> page) {
		return new BookingPage(page.map(BookingResponse::from).getContent(), page.getNumber(), page.getSize(),
				page.getTotalElements(), page.getTotalPages());
	}
}
