package com.labslot.booking;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record RejectionRequest(
		@NotBlank @Size(min = 5, max = 500) @Pattern(regexp = "[^\\x00]*", message = "contains an invalid character")
		String reason) {

	public RejectionRequest {
		reason = reason == null ? null : reason.strip();
	}
}
