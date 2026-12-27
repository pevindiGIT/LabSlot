package com.labslot.auth;

import java.time.Instant;

import com.labslot.user.Role;
import com.labslot.user.User;

public record UserResponse(Long id, String fullName, String email, Role role, Instant createdAt) {

	static UserResponse from(User user) {
		return new UserResponse(user.getId(), user.getFullName(), user.getEmail(), user.getRole(),
				user.getCreatedAt());
	}
}
