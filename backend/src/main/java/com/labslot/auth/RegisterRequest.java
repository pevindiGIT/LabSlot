package com.labslot.auth;

import java.nio.charset.StandardCharsets;
import java.util.Locale;

import com.labslot.user.Role;

import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record RegisterRequest(
		@NotBlank @Size(max = 100) String fullName,
		@NotBlank @Email @Size(max = 254) String email,
		@NotNull
		@Size(min = 8, max = 72, message = "must be 8 to 72 characters")
		@Pattern(regexp = "(?s)(?=.*\\p{L})(?=.*\\d).*", message = "must contain a letter and a digit")
		String password,
		@NotNull Role role) {

	public RegisterRequest {
		fullName = fullName == null ? null : fullName.strip();
		email = email == null ? null : email.strip().toLowerCase(Locale.ROOT);
	}

	/** BCrypt accepts at most 72 bytes, and non-ASCII characters take more than one. */
	@AssertTrue(message = "password is too long")
	public boolean isPasswordWithinByteLimit() {
		return password == null || password.getBytes(StandardCharsets.UTF_8).length <= 72;
	}

	@AssertTrue(message = "role must be STUDENT or LECTURER")
	public boolean isRoleAllowed() {
		return role != Role.ADMIN;
	}

	@Override
	public String toString() {
		// Keeps the password out of logs.
		return "RegisterRequest[email=" + email + ", role=" + role + "]";
	}
}
