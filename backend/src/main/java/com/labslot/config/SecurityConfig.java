package com.labslot.config;

import java.io.IOException;

import com.labslot.security.JwtAuthenticationFilter;
import com.labslot.security.JwtService;
import com.labslot.user.Role;
import com.labslot.user.UserRepository;

import jakarta.servlet.DispatcherType;
import jakarta.servlet.http.HttpServletResponse;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.security.web.header.writers.ReferrerPolicyHeaderWriter.ReferrerPolicy;

/** Admin-only endpoints go under /api/admin/** or use {@code @PreAuthorize("hasRole('ADMIN')")}. */
@Configuration
@EnableWebSecurity
@EnableMethodSecurity
public class SecurityConfig {

	@Bean
	SecurityFilterChain securityFilterChain(HttpSecurity http, JwtService jwtService, UserRepository users)
			throws Exception {
		return http
				// Safe to disable: authentication uses a header, never a cookie.
				.csrf(csrf -> csrf.disable())
				.logout(logout -> logout.disable())
				.requestCache(cache -> cache.disable())
				// On top of Spring's defaults (no-store, nosniff, frame denial, HSTS over HTTPS). The API serves
				// only JSON, so nothing may be loaded or framed.
				.headers(headers -> headers
						.contentSecurityPolicy(csp -> csp.policyDirectives("default-src 'none'; frame-ancestors 'none'"))
						.referrerPolicy(referrer -> referrer.policy(ReferrerPolicy.NO_REFERRER)))
				.sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
				.authorizeHttpRequests(requests -> requests
						// Lets error responses keep their own status instead of becoming 401.
						.dispatcherTypeMatchers(DispatcherType.ERROR).permitAll()
						.requestMatchers(HttpMethod.POST, "/api/auth/register", "/api/auth/login").permitAll()
						.requestMatchers(HttpMethod.GET, "/api/health").permitAll()
						.requestMatchers("/api/admin/**").hasRole(Role.ADMIN.name())
						.anyRequest().authenticated())
				.exceptionHandling(errors -> errors
						.authenticationEntryPoint((request, response, ex) -> {
							response.setHeader(HttpHeaders.WWW_AUTHENTICATE, "Bearer");
							writeProblem(response, HttpStatus.UNAUTHORIZED, "Authentication is required");
						})
						.accessDeniedHandler((request, response, ex) -> writeProblem(response, HttpStatus.FORBIDDEN,
								"You do not have permission to access this resource")))
				.addFilterBefore(new JwtAuthenticationFilter(jwtService, users),
						UsernamePasswordAuthenticationFilter.class)
				.build();
	}

	/** Callers pass constant text only, so no JSON escaping is needed. */
	private static void writeProblem(HttpServletResponse response, HttpStatus status, String detail)
			throws IOException {
		response.setStatus(status.value());
		response.setContentType(MediaType.APPLICATION_PROBLEM_JSON_VALUE);
		response.getWriter().write("{\"title\":\"%s\",\"status\":%d,\"detail\":\"%s\"}"
				.formatted(status.getReasonPhrase(), status.value(), detail));
	}
}
