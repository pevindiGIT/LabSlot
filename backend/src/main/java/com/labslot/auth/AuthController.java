package com.labslot.auth;

import com.labslot.security.AuthenticatedUser;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

	private final RegistrationService registrationService;

	private final LoginService loginService;

	private final CurrentUserService currentUserService;

	private final LoginThrottle loginThrottle;

	public AuthController(RegistrationService registrationService, LoginService loginService,
			CurrentUserService currentUserService, LoginThrottle loginThrottle) {
		this.loginThrottle = loginThrottle;
		this.registrationService = registrationService;
		this.loginService = loginService;
		this.currentUserService = currentUserService;
	}

	@PostMapping("/register")
	@ResponseStatus(HttpStatus.CREATED)
	public UserResponse register(@Valid @RequestBody RegisterRequest request) {
		return registrationService.register(request);
	}

	@PostMapping("/login")
	public LoginResponse login(@Valid @RequestBody LoginRequest request, HttpServletRequest http) {
		loginThrottle.attempt(request.email(), http.getRemoteAddr());
		LoginResponse response = loginService.login(request);
		loginThrottle.succeeded(request.email(), http.getRemoteAddr());
		return response;
	}

	@GetMapping("/me")
	public UserResponse me(@AuthenticationPrincipal AuthenticatedUser user) {
		return currentUserService.get(user.id());
	}
}
