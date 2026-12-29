package com.labslot.security;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

import com.labslot.user.Role;
import com.labslot.user.User;
import com.labslot.user.UserRepository;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.EnumSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.HttpMethod;
import org.springframework.test.web.servlet.assertj.MockMvcTester;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.servlet.mvc.method.annotation.RequestMappingHandlerMapping;

/**
 * Reads the endpoints from Spring itself, so a new one is checked without anyone remembering to add a test.
 */
@SpringBootTest
@AutoConfigureMockMvc
@Transactional
class EndpointSecurityTests {

	private static final List<String> PUBLIC = List.of("GET /api/health", "POST /api/auth/register",
			"POST /api/auth/login");

	@Autowired
	private MockMvcTester mvc;

	@Autowired
	private JwtService jwtService;

	@Autowired
	private UserRepository users;

	@Autowired
	@Qualifier("requestMappingHandlerMapping")
	private RequestMappingHandlerMapping mappings;

	/** "METHOD /path" of every API endpoint. */
	private List<String> endpoints() {
		List<String> endpoints = new ArrayList<>();
		mappings.getHandlerMethods().forEach((info, handler) -> {
			if (handler.getBeanType().getPackageName().startsWith("com.labslot")) {
				info.getMethodsCondition().getMethods().forEach(method -> info.getPatternValues()
						.forEach(path -> endpoints.add(method.name() + " " + path)));
			}
		});
		return endpoints;
	}

	private int status(String endpoint, String token) {
		String[] parts = endpoint.split(" ");
		var request = mvc.method(HttpMethod.valueOf(parts[0]))
				.uri(parts[1].replace("{id}", UUID.randomUUID().toString()))
				.contentType("application/json")
				.content("{}");
		if (token != null) {
			request.header("Authorization", "Bearer " + token);
		}
		return request.exchange().getResponse().getStatus();
	}

	@Test
	void everyNonPublicEndpointNeedsAToken() {
		List<String> endpoints = endpoints();

		assertThat(endpoints).containsAll(PUBLIC).hasSizeGreaterThanOrEqualTo(20);
		assertThat(endpoints).filteredOn(endpoint -> !PUBLIC.contains(endpoint))
				.allSatisfy(endpoint -> assertThat(status(endpoint, null)).as(endpoint).isEqualTo(401));
	}

	@ParameterizedTest
	@EnumSource(value = Role.class, names = { "STUDENT", "LECTURER" })
	void everyAdminEndpointIsForbiddenToOtherRoles(Role role) {
		String token = jwtService.generateToken(
				users.saveAndFlush(new User("Probe", "endpoint-probe@example.invalid", "hash", role)));

		assertThat(endpoints()).filteredOn(endpoint -> endpoint.contains(" /api/admin/"))
				.hasSizeGreaterThanOrEqualTo(10)
				.allSatisfy(endpoint -> assertThat(status(endpoint, token)).as(endpoint).isEqualTo(403));
	}

	@Test
	void responsesCarrySecurityHeaders() {
		assertThat(mvc.get().uri("/api/health"))
				.hasHeader("X-Content-Type-Options", "nosniff")
				.hasHeader("X-Frame-Options", "DENY")
				.hasHeader("Referrer-Policy", "no-referrer")
				.hasHeader("Content-Security-Policy", "default-src 'none'; frame-ancestors 'none'")
				.hasHeader("Cache-Control", "no-cache, no-store, max-age=0, must-revalidate");
	}

	@Test
	void otherOriginsAreNotAllowed() {
		var preflight = mvc.options().uri("/api/resources")
				.header("Origin", "https://attacker.example")
				.header("Access-Control-Request-Method", "GET")
				.exchange();
		var simple = mvc.get().uri("/api/health").header("Origin", "https://attacker.example").exchange();

		assertThat(preflight.getResponse().getHeader("Access-Control-Allow-Origin")).isNull();
		assertThat(simple.getResponse().getHeader("Access-Control-Allow-Origin")).isNull();
	}
}
