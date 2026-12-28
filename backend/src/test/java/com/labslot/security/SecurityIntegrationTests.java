package com.labslot.security;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.Map;

import com.labslot.user.Role;
import com.labslot.user.User;
import com.labslot.user.UserRepository;
import com.jayway.jsonpath.JsonPath;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.EnumSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.test.web.servlet.assertj.MockMvcTester;
import org.springframework.test.web.servlet.assertj.MvcTestResult;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

/** Runs against the configured database; every test is rolled back. */
@SpringBootTest
@AutoConfigureMockMvc
@Transactional
@Import(SecurityIntegrationTests.ProbeController.class)
class SecurityIntegrationTests {

	/** Stands in for future endpoints. */
	@TestConfiguration
	@RestController
	static class ProbeController {

		@GetMapping("/api/probe")
		String probe(@AuthenticationPrincipal AuthenticatedUser user) {
			return user.email();
		}

		@GetMapping("/api/admin/probe")
		String adminPath() {
			return "admin";
		}

		@PreAuthorize("hasRole('ADMIN')")
		@GetMapping("/api/probe/admin-method")
		String adminMethod() {
			return "admin";
		}
	}

	@Autowired
	private MockMvcTester mvc;

	@Autowired
	private JwtService jwtService;

	@Autowired
	private UserRepository users;

	@Value("${labslot.jwt.secret}")
	private String secret;

	private User saved(Role role) {
		return users.saveAndFlush(new User("Probe", "security-test@example.invalid", "hash", role));
	}

	private MvcTestResult get(String uri, String token) {
		var request = mvc.get().uri(uri);
		if (token != null) {
			request.header("Authorization", "Bearer " + token);
		}
		return request.exchange();
	}

	private static void assertUnauthorized(MvcTestResult result) {
		assertThat(result).hasStatus(401).hasHeader("WWW-Authenticate", "Bearer");
		assertThat(result).bodyJson().extractingPath("$.status").isEqualTo(401);
	}

	@Test
	void protectedEndpointNeedsAToken() {
		assertUnauthorized(get("/api/probe", null));
		assertUnauthorized(get("/api/does-not-exist", null));
	}

	@Test
	void validTokenAuthenticatesWithoutCreatingASession() {
		MvcTestResult result = get("/api/probe", jwtService.generateToken(saved(Role.STUDENT)));

		assertThat(result).hasStatusOk().hasBodyTextEqualTo("security-test@example.invalid");
		assertThat(result.getRequest().getSession(false)).isNull();
	}

	@Test
	void expiredOrInvalidTokenIsUnauthorized() {
		User user = saved(Role.STUDENT);
		Clock twoHoursAgo = Clock.fixed(Instant.now().minus(Duration.ofHours(2)), ZoneOffset.UTC);

		assertUnauthorized(get("/api/probe",
				new JwtService(secret, Duration.ofMinutes(60), twoHoursAgo).generateToken(user)));
		assertUnauthorized(get("/api/probe", "garbage"));
	}

	@Test
	void studentIsForbiddenFromAdminEndpoints() {
		String token = jwtService.generateToken(saved(Role.STUDENT));

		for (String uri : new String[] { "/api/admin/probe", "/api/probe/admin-method" }) {
			MvcTestResult result = get(uri, token);
			assertThat(result).hasStatus(403);
			assertThat(result).bodyJson().extractingPath("$.status").isEqualTo(403);
		}
	}

	@Test
	void adminReachesAdminEndpoints() {
		String token = jwtService.generateToken(saved(Role.ADMIN));

		assertThat(get("/api/admin/probe", token)).hasStatusOk();
		assertThat(get("/api/probe/admin-method", token)).hasStatusOk();
	}

	@Test
	void adminClaimDoesNotOverrideStoredRole() {
		saved(Role.STUDENT);
		String adminClaim = jwtService
				.generateToken(new User("Probe", "security-test@example.invalid", "hash", Role.ADMIN));

		assertThat(get("/api/admin/probe", adminClaim)).hasStatus(403);
	}

	@Test
	void tokenFromLoginOpensProtectedEndpoints() throws Exception {
		String credentials = """
				{"fullName":"Probe","email":"security-test@example.invalid","password":"secret123","role":"STUDENT"}
				""";
		assertThat(mvc.post().uri("/api/auth/register").contentType("application/json").content(credentials))
				.hasStatus(201);
		MvcTestResult login = mvc.post().uri("/api/auth/login").contentType("application/json")
				.content(credentials).exchange();
		assertThat(login).hasStatusOk();
		String token = JsonPath.read(login.getResponse().getContentAsString(), "$.accessToken");

		assertThat(get("/api/probe", token)).hasStatusOk().hasBodyTextEqualTo("security-test@example.invalid");
	}

	@ParameterizedTest
	@EnumSource(Role.class)
	void meReturnsOnlyTheTokenOwnersDetails(Role role) throws Exception {
		User user = saved(role);
		User other = users.saveAndFlush(new User("Other", "other-test@example.invalid", "hash", Role.STUDENT));

		// An id in the request is ignored.
		MvcTestResult result = get("/api/auth/me?id=" + other.getId(), jwtService.generateToken(user));

		assertThat(result).hasStatusOk();
		Map<String, Object> body = JsonPath.read(result.getResponse().getContentAsString(), "$");
		assertThat(body).containsOnlyKeys("id", "fullName", "email", "role", "createdAt")
				.containsEntry("id", user.getId().intValue())
				.containsEntry("fullName", "Probe")
				.containsEntry("email", "security-test@example.invalid")
				.containsEntry("role", role.name());
	}

	@Test
	void meNeedsAValidToken() {
		User user = saved(Role.STUDENT);
		Clock twoHoursAgo = Clock.fixed(Instant.now().minus(Duration.ofHours(2)), ZoneOffset.UTC);
		Duration hour = Duration.ofMinutes(60);

		assertUnauthorized(get("/api/auth/me", null));
		assertUnauthorized(get("/api/auth/me", "garbage"));
		assertUnauthorized(get("/api/auth/me",
				new JwtService("another-signing-secret-of-32-bytes!", hour, Clock.systemUTC()).generateToken(user)));
		assertUnauthorized(get("/api/auth/me", new JwtService(secret, hour, twoHoursAgo).generateToken(user)));
	}

	@Test
	void publicEndpointsNeedNoTokenAndTolerateABadOne() {
		assertThat(get("/api/health", null)).hasStatusOk();
		assertThat(get("/api/health", "garbage")).hasStatusOk();
		// Both reach request validation.
		assertThat(mvc.post().uri("/api/auth/register").contentType("application/json").content("{}"))
				.hasStatus(400);
		assertThat(mvc.post().uri("/api/auth/login").contentType("application/json").content("{}")
				.header("Authorization", "Bearer garbage")).hasStatus(400);
	}
}
