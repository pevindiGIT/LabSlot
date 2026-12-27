package com.labslot.auth;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.sql.SQLException;

import com.labslot.user.Role;
import com.labslot.user.User;
import com.labslot.user.UserRepository;

import org.hibernate.exception.ConstraintViolationException;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;

class RegistrationServiceTests {

	private final UserRepository users = mock(UserRepository.class);

	private final PasswordEncoder encoder = new BCryptPasswordEncoder();

	private final RegistrationService service = new RegistrationService(users, encoder);

	private static RegisterRequest request(Role role) {
		return new RegisterRequest("Ada Lovelace", " Ada@Example.com ", "secret123", role);
	}

	@Test
	void savesNormalizedEmailAndHashedPassword() {
		when(users.saveAndFlush(any(User.class))).thenAnswer(call -> call.getArgument(0));

		UserResponse response = service.register(request(Role.STUDENT));

		ArgumentCaptor<User> saved = ArgumentCaptor.forClass(User.class);
		verify(users).saveAndFlush(saved.capture());
		assertThat(saved.getValue().getPassword()).isNotEqualTo("secret123");
		assertThat(encoder.matches("secret123", saved.getValue().getPassword())).isTrue();
		assertThat(response.email()).isEqualTo("ada@example.com");
	}

	@Test
	void rejectsExistingEmail() {
		when(users.existsByEmail("ada@example.com")).thenReturn(true);

		assertThatThrownBy(() -> service.register(request(Role.STUDENT)))
				.isInstanceOf(EmailAlreadyUsedException.class);
		verify(users, never()).saveAndFlush(any());
	}

	@Test
	void reportsConcurrentDuplicateAsExistingEmail() {
		when(users.saveAndFlush(any(User.class))).thenThrow(new DataIntegrityViolationException("duplicate",
				new ConstraintViolationException("duplicate", new SQLException(), "users_email_key")));

		assertThatThrownBy(() -> service.register(request(Role.LECTURER)))
				.isInstanceOf(EmailAlreadyUsedException.class);
	}

	@Test
	void rejectsAdminRole() {
		assertThatThrownBy(() -> service.register(request(Role.ADMIN))).isInstanceOf(IllegalArgumentException.class);
		verify(users, never()).saveAndFlush(any());
	}
}
