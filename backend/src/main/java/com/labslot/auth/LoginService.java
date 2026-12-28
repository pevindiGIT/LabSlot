package com.labslot.auth;

import java.nio.charset.StandardCharsets;

import com.labslot.security.JwtService;
import com.labslot.user.User;
import com.labslot.user.UserRepository;

import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

@Service
public class LoginService {

	private final UserRepository users;

	private final PasswordEncoder passwordEncoder;

	private final JwtService jwtService;

	/** Checked for unknown emails, so they take about as long as a wrong password. */
	private final String dummyHash;

	public LoginService(UserRepository users, PasswordEncoder passwordEncoder, JwtService jwtService) {
		this.users = users;
		this.passwordEncoder = passwordEncoder;
		this.jwtService = jwtService;
		this.dummyHash = passwordEncoder.encode("no-such-user");
	}

	public LoginResponse login(LoginRequest request) {
		// BCrypt reads only the first 72 bytes, so a longer password must not match.
		if (request.password().getBytes(StandardCharsets.UTF_8).length > 72) {
			throw new InvalidCredentialsException();
		}
		User user = users.findByEmail(request.email()).orElse(null);
		boolean matches = passwordEncoder.matches(request.password(), user == null ? dummyHash : user.getPassword());
		if (user == null || !matches) {
			throw new InvalidCredentialsException();
		}
		return new LoginResponse(jwtService.generateToken(user), "Bearer", jwtService.expiration().toSeconds(),
				UserResponse.from(user));
	}
}
