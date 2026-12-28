package com.labslot.auth;

import com.labslot.user.User;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/** Password rules are not repeated here: a wrong password is a 401, not a validation error. */
public record LoginRequest(
		@NotBlank @Email @Size(max = 254) String email,
		@NotBlank @Size(max = 72) String password) {

	public LoginRequest {
		email = User.normalizeEmail(email);
	}

	@Override
	public String toString() {
		// Keeps the password out of logs.
		return "LoginRequest[email=" + email + "]";
	}
}
