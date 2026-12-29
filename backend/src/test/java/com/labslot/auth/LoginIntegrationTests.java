package com.labslot.auth;

import static org.assertj.core.api.Assertions.assertThat;

import com.labslot.user.Role;
import com.labslot.user.User;
import com.labslot.user.UserRepository;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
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
class LoginIntegrationTests {

	private static final String EMAIL = "login-test@example.invalid";

	@Autowired
	private MockMvcTester mvc;

	@Autowired
	private UserRepository users;

	@Autowired
	private PasswordEncoder encoder;

	private String storedHash;

	@BeforeEach
	void createUser() {
		storedHash = encoder.encode("secret123");
		users.saveAndFlush(new User("Test User", EMAIL, storedHash, Role.STUDENT));
	}

	private MvcTestResult login(String body) {
		return mvc.post().uri("/api/auth/login").contentType(MediaType.APPLICATION_JSON).content(body).exchange();
	}

	private MvcTestResult login(String email, String password) {
		return login("""
				{"email":"%s","password":"%s"}
				""".formatted(email, password));
	}

	@Test
	void returnsTokenAndUserWithoutPasswordData() {
		MvcTestResult result = login(EMAIL.toUpperCase(), "secret123");

		assertThat(result).hasStatusOk();
		assertThat(result).bodyJson().extractingPath("$.tokenType").isEqualTo("Bearer");
		assertThat(result).bodyJson().extractingPath("$.expiresIn").isEqualTo(3600);
		assertThat(result).bodyJson().hasPath("$.accessToken").hasPath("$.user.id");
		assertThat(result).bodyJson().extractingPath("$.user.fullName").isEqualTo("Test User");
		assertThat(result).bodyJson().extractingPath("$.user.email").isEqualTo(EMAIL);
		assertThat(result).bodyJson().extractingPath("$.user.role").isEqualTo("STUDENT");
		assertThat(result).bodyJson().doesNotHavePath("$.user.password");
		assertThat(result).bodyText().doesNotContain("secret123", storedHash, "$2a$");
	}

	@Test
	void wrongPasswordAndUnknownEmailGetTheSameResponse() throws Exception {
		MvcTestResult wrongPassword = login(EMAIL, "wrong-password1");
		MvcTestResult unknownEmail = login("nobody@example.invalid", "secret123");

		assertThat(wrongPassword).hasStatus(401).hasHeader("WWW-Authenticate", "Bearer");
		assertThat(unknownEmail).hasStatus(401).hasHeader("WWW-Authenticate", "Bearer");
		assertThat(unknownEmail.getResponse().getContentAsString())
				.isEqualTo(wrongPassword.getResponse().getContentAsString())
				.doesNotContain(storedHash);
	}

	@ParameterizedTest
	@CsvSource({ "'', secret123, email", "not-an-email, secret123, email",
			"login-test@example.invalid, '', password" })
	void invalidFieldsReturnBadRequest(String email, String password, String field) {
		MvcTestResult result = login(email, password);

		assertThat(result).hasStatus(400);
		assertThat(result).bodyJson().hasPath("$.errors." + field);
	}

	@Test
	void repeatedFailuresAreThrottledEvenForTheRightPassword() {
		// Its own email: the counts outlive the test's transaction.
		String email = "throttle-test@example.invalid";
		users.saveAndFlush(new User("Test User", email, storedHash, Role.STUDENT));
		for (int attempt = 0; attempt < 5; attempt++) {
			assertThat(login(email, "wrong-password1")).hasStatus(401);
		}

		MvcTestResult result = login(email.toUpperCase(), "secret123");

		assertThat(result).hasStatus(429).containsHeader("Retry-After");
		assertThat(result).bodyText().doesNotContain("accessToken");
	}

	@Test
	void missingFieldsReturnBadRequest() {
		MvcTestResult result = login("{}");

		assertThat(result).hasStatus(400);
		assertThat(result).bodyJson().hasPath("$.errors.email").hasPath("$.errors.password");
	}
}
