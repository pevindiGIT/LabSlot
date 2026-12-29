package com.labslot.resource;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

/** Body for create and full update. PostgreSQL text cannot hold the NUL character. */
public record ResourceRequest(
		@NotBlank @Size(max = 100) @Pattern(regexp = ResourceRequest.NO_NUL, message = ResourceRequest.NUL_MESSAGE)
		String name,
		@Size(max = 1000) @Pattern(regexp = ResourceRequest.NO_NUL, message = ResourceRequest.NUL_MESSAGE)
		String description,
		@NotNull ResourceType type,
		@NotBlank @Size(max = 150) @Pattern(regexp = ResourceRequest.NO_NUL, message = ResourceRequest.NUL_MESSAGE)
		String location,
		@Positive Integer capacity,
		@NotNull @Positive Integer quantity) {

	static final String NO_NUL = "[^\\x00]*";

	static final String NUL_MESSAGE = "contains an invalid character";

	public ResourceRequest {
		name = name == null ? null : name.strip();
		location = location == null ? null : location.strip();
		description = description == null || description.isBlank() ? null : description.strip();
	}
}
