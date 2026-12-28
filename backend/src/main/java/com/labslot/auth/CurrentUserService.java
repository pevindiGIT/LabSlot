package com.labslot.auth;

import com.labslot.user.UserRepository;

import org.springframework.stereotype.Service;

@Service
public class CurrentUserService {

	private final UserRepository users;

	public CurrentUserService(UserRepository users) {
		this.users = users;
	}

	/** The id must come from the authenticated principal, never from the request. */
	public UserResponse get(Long authenticatedId) {
		return users.findById(authenticatedId).map(UserResponse::from).orElseThrow();
	}
}
