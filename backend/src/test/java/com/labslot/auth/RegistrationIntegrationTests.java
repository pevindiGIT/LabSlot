package com.labslot.auth;

import static org.assertj.core.api.Assertions.assertThat;

import com.labslot.user.Role;
import com.labslot.user.User;
import com.labslot.user.UserRepository;

import jakarta.persistence.EntityManager;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.web.servlet.assertj.MockMvcTester;
import org.springframework.test.web.servlet.assertj.MvcTestResult;
import org.springframework.transaction.annotation.Transactional;

/** Runs against the configured database; every test is rolled back. */
@SpringBootTest
@AutoConfigureMockMvc
@Transactional
class RegistrationIntegrationTests {

	private static final String EMAIL = "registration-test@example.invalid";

	@Autowired
	private MockMvcTester mvc;

	@Autowired
	private UserRepository users;

	@Autowired
	private PasswordEncoder encoder;

	@Autowired
	private EntityManager entityManager;

	private MvcTestResult register(String email, String password, String role) {
		return mvc.post().uri("/api/auth/register").contentType(MediaType.APPLICATION_JSON).content("""
				{"fullName":"Test User","email":"%s","password":"%s","role":"%s"}
				""".formatted(email, password, role)).exchange();
	}

	@ParameterizedTest
	@ValueSource(strings = { "STUDENT", "LECTURER" })
	void registersAndPersistsUserWithHashedPassword(String role) {
		MvcTestResult result = register(EMAIL, "secret123", role);

		assertThat(result).hasStatus(201);
		assertThat(result).bodyJson().extractingPath("$.email").isEqualTo(EMAIL);
		assertThat(result).bodyJson().doesNotHavePath("$.password");
		assertThat(result).bodyText().doesNotContain("secret123", "$2a$");

		entityManager.clear();
		User user = users.findByEmail(EMAIL).orElseThrow();
		assertThat(user.getId()).isNotNull();
		assertThat(user.getRole()).isEqualTo(Role.valueOf(role));
		assertThat(user.getCreatedAt()).isNotNull();
		assertThat(user.getUpdatedAt()).isNotNull();
		assertThat(encoder.matches("secret123", user.getPassword())).isTrue();
	}

	@Test
	void duplicateEmailIgnoringCaseReturnsConflict() {
		assertThat(register(EMAIL, "secret123", "STUDENT")).hasStatus(201);

		assertThat(register(EMAIL.toUpperCase(), "secret123", "STUDENT")).hasStatus(409);
	}

	@Test
	void invalidEmailReturnsBadRequest() {
		MvcTestResult result = register("not-an-email", "secret123", "STUDENT");

		assertThat(result).hasStatus(400);
		assertThat(result).bodyJson().hasPath("$.errors.email");
	}

	@ParameterizedTest
	@ValueSource(strings = { "short1", "lettersonly", "1234567890" })
	void weakPasswordReturnsBadRequestWithoutEchoingIt(String password) {
		MvcTestResult result = register(EMAIL, password, "STUDENT");

		assertThat(result).hasStatus(400);
		assertThat(result).bodyJson().hasPath("$.errors.password");
		assertThat(result).bodyText().doesNotContain(password);
		assertThat(users.existsByEmail(EMAIL)).isFalse();
	}

	@Test
	void passwordOverBcryptByteLimitReturnsBadRequest() {
		// 42 characters, 82 bytes.
		assertThat(register(EMAIL, "é".repeat(40) + "a1", "STUDENT")).hasStatus(400);
	}

	// "2" is Jackson's ordinal form of ADMIN.
	@ParameterizedTest
	@ValueSource(strings = { "ADMIN", "2", "SUPERUSER" })
	void adminOrUnknownRoleReturnsBadRequest(String role) {
		assertThat(register(EMAIL, "secret123", role)).hasStatus(400);
		assertThat(users.existsByEmail(EMAIL)).isFalse();
	}
}
