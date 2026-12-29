package com.labslot.booking;

import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.web.ErrorResponseException;

/** An overlap with an approved booking, or an action the booking's current state does not allow. */
public class BookingConflictException extends ErrorResponseException {

	public BookingConflictException(String detail) {
		super(HttpStatus.CONFLICT, ProblemDetail.forStatusAndDetail(HttpStatus.CONFLICT, detail), null);
	}
}
