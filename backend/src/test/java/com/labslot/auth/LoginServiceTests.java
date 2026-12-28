package com.labslot.auth;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.spy;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.Duration;
import java.util.Optional;

import com.labslot.security.JwtService;
import com.labslot.security.TokenClaims;
import com.labslot.user.Role;
import com.labslot.user.User;
import com.labslot.user.UserRepository;

import org.junit.jupiter.api.Test;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;

class LoginServiceTests {

	private final UserRepository users = mock(UserRepository.class);

	private final PasswordEncoder encoder = spy(new BCryptPasswordEncoder());

	private final JwtService jwtService = new JwtService("unit-test-secret-0123456789-abcdefgh",
			Duration.ofMinutes(60));

	private final LoginService service = new LoginService(users, encoder, jwtService);

	private void storeUser(String password) {
		// Encoded first: calling the spy inside thenReturn would break the stubbing.
		User user = new User("Ada", "ada@example.com", encoder.encode(password), Role.LECTURER);
		when(users.findByEmail("ada@example.com")).thenReturn(Optional.of(user));
	}

	@Test
	void returnsTokenForCorrectPassword() {
		storeUser("secret123");

		LoginResponse response = service.login(new LoginRequest(" Ada@Example.com ", "secret123"));

		assertThat(response.tokenType()).isEqualTo("Bearer");
		assertThat(response.expiresIn()).isEqualTo(3600);
		assertThat(response.user().role()).isEqualTo(Role.LECTURER);
		assertThat(jwtService.parse(response.accessToken()))
				.isEqualTo(new TokenClaims("ada@example.com", Role.LECTURER));
	}

	@Test
	void rejectsWrongPassword() {
		storeUser("secret123");

		assertThatThrownBy(() -> service.login(new LoginRequest("ada@example.com", "secret124")))
				.isInstanceOf(InvalidCredentialsException.class);
	}

	@Test
	void rejectsUnknownEmailAfterCheckingAHash() {
		assertThatThrownBy(() -> service.login(new LoginRequest("nobody@example.com", "secret123")))
				.isInstanceOf(InvalidCredentialsException.class);
		verify(encoder).matches(anyString(), anyString());
	}

	@Test
	void rejectsLongerPasswordSharingTheFirst72Bytes() {
		// 37 two-byte characters are 74 bytes; the first 36 are exactly 72.
		storeUser("é".repeat(36));

		assertThatThrownBy(() -> service.login(new LoginRequest("ada@example.com", "é".repeat(37))))
				.isInstanceOf(InvalidCredentialsException.class);
	}
}
