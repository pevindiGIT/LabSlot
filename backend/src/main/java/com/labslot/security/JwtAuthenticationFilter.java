package com.labslot.security;

import java.io.IOException;
import java.util.List;

import com.labslot.user.User;
import com.labslot.user.UserRepository;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

import org.springframework.http.HttpHeaders;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.jwt.JwtException;
import org.springframework.web.filter.OncePerRequestFilter;

/**
 * Authenticates requests that carry a valid Bearer token. Other requests continue
 * unauthenticated, so public endpoints still work and protected ones answer 401.
 * Not a bean, so that it runs only inside the security filter chain.
 */
public class JwtAuthenticationFilter extends OncePerRequestFilter {

	private static final String PREFIX = "Bearer ";

	private final JwtService jwtService;

	private final UserRepository users;

	public JwtAuthenticationFilter(JwtService jwtService, UserRepository users) {
		this.jwtService = jwtService;
		this.users = users;
	}

	@Override
	protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
			throws ServletException, IOException {
		String header = request.getHeader(HttpHeaders.AUTHORIZATION);
		if (header != null && header.regionMatches(true, 0, PREFIX, 0, PREFIX.length())) {
			authenticate(header.substring(PREFIX.length()).strip());
		}
		chain.doFilter(request, response);
	}

	private void authenticate(String token) {
		TokenClaims claims;
		try {
			claims = jwtService.parse(token);
		}
		catch (JwtException ex) {
			// Deliberately not logged: the message can contain parts of the token.
			return;
		}
		users.findByEmail(claims.email()).ifPresent(this::setAuthentication);
	}

	/** The authority comes from the stored role, never from the token. */
	private void setAuthentication(User user) {
		AuthenticatedUser principal = new AuthenticatedUser(user.getId(), user.getEmail(), user.getRole());
		SecurityContext context = SecurityContextHolder.createEmptyContext();
		context.setAuthentication(UsernamePasswordAuthenticationToken.authenticated(principal, null,
				List.of(new SimpleGrantedAuthority("ROLE_" + user.getRole().name()))));
		SecurityContextHolder.setContext(context);
	}
}
