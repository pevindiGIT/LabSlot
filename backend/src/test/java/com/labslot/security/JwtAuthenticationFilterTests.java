package com.labslot.security;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import java.time.Duration;
import java.util.Optional;

import com.labslot.user.Role;
import com.labslot.user.User;
import com.labslot.user.UserRepository;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.mock.web.MockFilterChain;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;

class JwtAuthenticationFilterTests {

	private final JwtService jwtService = new JwtService("unit-test-secret-0123456789-abcdefgh",
			Duration.ofMinutes(60));

	private final UserRepository users = mock(UserRepository.class);

	private final JwtAuthenticationFilter filter = new JwtAuthenticationFilter(jwtService, users);

	@AfterEach
	void clearContext() {
		SecurityContextHolder.clearContext();
	}

	private static User user(Role role) {
		return new User("Ada", "ada@example.com", "hash", role);
	}

	private Authentication filter(String authorization) throws Exception {
		MockHttpServletRequest request = new MockHttpServletRequest();
		if (authorization != null) {
			request.addHeader("Authorization", authorization);
		}
		MockFilterChain chain = new MockFilterChain();
		filter.doFilter(request, new MockHttpServletResponse(), chain);
		assertThat(chain.getRequest()).as("request continues down the chain").isNotNull();
		return SecurityContextHolder.getContext().getAuthentication();
	}

	@Test
	void authenticatesWithTheStoredRoleNotTheTokenRole() throws Exception {
		String adminToken = jwtService.generateToken(user(Role.ADMIN));
		when(users.findByEmail("ada@example.com")).thenReturn(Optional.of(user(Role.STUDENT)));

		Authentication authentication = filter("Bearer " + adminToken);

		assertThat(authentication.getAuthorities()).extracting("authority").containsExactly("ROLE_STUDENT");
		assertThat(authentication.getPrincipal())
				.isEqualTo(new AuthenticatedUser(null, "ada@example.com", Role.STUDENT));
		assertThat(authentication.getCredentials()).isNull();
	}

	@Test
	void ignoresTokenOfUnknownUser() throws Exception {
		when(users.findByEmail("ada@example.com")).thenReturn(Optional.empty());

		assertThat(filter("Bearer " + jwtService.generateToken(user(Role.STUDENT)))).isNull();
	}

	@ParameterizedTest
	@ValueSource(strings = { "Bearer garbage", "Bearer ", "Basic YWRhOnNlY3JldA==" })
	void ignoresUnusableHeader(String header) throws Exception {
		assertThat(filter(header)).isNull();
		verifyNoInteractions(users);
	}

	@Test
	void ignoresRequestWithoutHeader() throws Exception {
		assertThat(filter(null)).isNull();
		verifyNoInteractions(users);
	}
}
