package com.labslot.auth;

public record LoginResponse(String accessToken, String tokenType, long expiresIn, UserResponse user) {

	@Override
	public String toString() {
		// Keeps the token out of logs.
		return "LoginResponse[user=" + user + "]";
	}
}
