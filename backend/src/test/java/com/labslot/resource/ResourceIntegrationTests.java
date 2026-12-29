package com.labslot.resource;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

import com.jayway.jsonpath.JsonPath;
import com.labslot.security.JwtService;
import com.labslot.user.Role;
import com.labslot.user.User;
import com.labslot.user.UserRepository;

import jakarta.persistence.EntityManager;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.params.provider.EnumSource;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.assertj.MockMvcTester;
import org.springframework.test.web.servlet.assertj.MvcTestResult;
import org.springframework.transaction.annotation.Transactional;

/** Runs against the configured database; every test is rolled back. */
@SpringBootTest
@AutoConfigureMockMvc
@Transactional
class ResourceIntegrationTests {

	private static final String ADMIN_URI = "/api/admin/resources";

	/** Unique, so rows already in the database never match the filtered queries. */
	private final String location = "Test block " + UUID.randomUUID();

	@Autowired
	private MockMvcTester mvc;

	@Autowired
	private JwtService jwtService;

	@Autowired
	private UserRepository users;

	@Autowired
	private ResourceRepository resources;

	@Autowired
	private EntityManager entityManager;

	@Autowired
	private JdbcTemplate jdbc;

	private String token(Role role) {
		return jwtService.generateToken(users.saveAndFlush(
				new User("Probe", "resource-" + role.name().toLowerCase() + "@example.invalid", "hash", role)));
	}

	private MvcTestResult call(HttpMethod method, String uri, String token, String body) {
		var request = mvc.method(method).uri(uri);
		if (token != null) {
			request.header("Authorization", "Bearer " + token);
		}
		if (body != null) {
			request.contentType(MediaType.APPLICATION_JSON).content(body);
		}
		return request.exchange();
	}

	private MvcTestResult search(String uri, String token, String... params) {
		var request = mvc.get().uri(uri).header("Authorization", "Bearer " + token).param("location", location);
		for (int i = 0; i < params.length; i += 2) {
			request.param(params[i], params[i + 1]);
		}
		return request.exchange();
	}

	private Resource saved(String name, ResourceType type, int quantity) {
		return resources.saveAndFlush(new Resource(name, name + " description", type, location, null, quantity));
	}

	private String body(String name) {
		return """
				{"name":"%s","description":"Bench","type":"LAB","location":"%s","capacity":30,"quantity":1}
				""".formatted(name, location);
	}

	private static List<String> names(MvcTestResult result) throws Exception {
		assertThat(result).hasStatusOk();
		return JsonPath.read(result.getResponse().getContentAsString(), "$.content[*].name");
	}

	@Test
	void adminCreatesUpdatesAndReadsAResource() throws Exception {
		String admin = token(Role.ADMIN);

		MvcTestResult created = call(HttpMethod.POST, ADMIN_URI, admin, body("Physics lab"));

		assertThat(created).hasStatus(201);
		assertThat(created).bodyJson().extractingPath("$.status").isEqualTo("ACTIVE");
		assertThat(created).bodyJson().hasPath("$.createdAt").hasPath("$.updatedAt");
		String id = JsonPath.read(created.getResponse().getContentAsString(), "$.id");
		assertThat(created).hasHeader("Location", ADMIN_URI + "/" + id);
		entityManager.clear();
		Resource stored = resources.findById(UUID.fromString(id)).orElseThrow();
		Instant createdAt = stored.getCreatedAt();
		Instant updatedAt = stored.getUpdatedAt();

		MvcTestResult updated = call(HttpMethod.PUT, ADMIN_URI + "/" + id, admin, """
				{"name":"Scope","type":"EQUIPMENT","location":"%s","quantity":4}
				""".formatted(location));

		assertThat(updated).hasStatusOk().bodyJson().extractingPath("$.name").isEqualTo("Scope");
		entityManager.clear();
		stored = resources.findById(UUID.fromString(id)).orElseThrow();
		assertThat(stored.getType()).isEqualTo(ResourceType.EQUIPMENT);
		assertThat(stored.getQuantity()).isEqualTo(4);
		assertThat(stored.getCapacity()).isNull();
		assertThat(stored.getDescription()).isNull();
		assertThat(stored.getCreatedAt()).isEqualTo(createdAt);
		assertThat(stored.getUpdatedAt()).isAfter(updatedAt);
		assertThat(call(HttpMethod.GET, ADMIN_URI + "/" + id, admin, null)).hasStatusOk()
				.bodyJson().extractingPath("$.quantity").isEqualTo(4);
	}

	@Test
	void deactivationHidesAResourceFromBrowsingUntilReactivated() throws Exception {
		String admin = token(Role.ADMIN);
		String student = token(Role.STUDENT);
		UUID id = saved("Lab", ResourceType.LAB, 1).getId();
		String statusUri = ADMIN_URI + "/" + id + "/status";

		assertThat(call(HttpMethod.PATCH, statusUri, admin, "{\"status\":\"INACTIVE\"}")).hasStatusOk()
				.bodyJson().extractingPath("$.status").isEqualTo("INACTIVE");

		assertThat(call(HttpMethod.GET, "/api/resources/" + id, student, null)).hasStatus(404);
		assertThat(names(search("/api/resources", student))).isEmpty();
		// Admins see only ACTIVE resources on the browsing endpoints too.
		assertThat(names(search("/api/resources", admin))).isEmpty();
		assertThat(call(HttpMethod.GET, ADMIN_URI + "/" + id, admin, null)).hasStatusOk();
		assertThat(names(search(ADMIN_URI, admin, "status", "INACTIVE"))).containsExactly("Lab");
		assertThat(names(search(ADMIN_URI, admin, "status", "ACTIVE"))).isEmpty();

		assertThat(call(HttpMethod.PATCH, statusUri, admin, "{\"status\":\"ACTIVE\"}")).hasStatusOk();
		assertThat(call(HttpMethod.GET, "/api/resources/" + id, student, null)).hasStatusOk();
	}

	@ParameterizedTest
	@EnumSource(Role.class)
	void everyRoleBrowsesActiveResources(Role role) throws Exception {
		String token = token(role);
		UUID id = saved("Lab", ResourceType.LAB, 1).getId();

		assertThat(names(search("/api/resources", token))).containsExactly("Lab");
		assertThat(call(HttpMethod.GET, "/api/resources/" + id, token, null)).hasStatusOk()
				.bodyJson().extractingPath("$.name").isEqualTo("Lab");
	}

	@Test
	void filtersByTypeLocationAndKeyword() throws Exception {
		String student = token(Role.STUDENT);
		saved("Chemistry lab", ResourceType.LAB, 1);
		saved("Microscope", ResourceType.EQUIPMENT, 2);
		saved("100% oven", ResourceType.EQUIPMENT, 3);

		assertThat(names(search("/api/resources", student, "type", "LAB"))).containsExactly("Chemistry lab");
		assertThat(names(search("/api/resources", student, "keyword", "MICRO"))).containsExactly("Microscope");
		assertThat(names(search("/api/resources", student, "keyword", "lab desc"))).containsExactly("Chemistry lab");
		// LIKE wildcards are ordinary characters.
		assertThat(names(search("/api/resources", student, "keyword", "%"))).containsExactly("100% oven");
		assertThat(names(search("/api/resources", student, "keyword", "_"))).isEmpty();
		assertThat(names(search("/api/resources", student, "type", "LAB", "keyword", "micro"))).isEmpty();
		MvcTestResult otherCase = mvc.get().uri("/api/resources").header("Authorization", "Bearer " + student)
				.param("location", location.toUpperCase()).exchange();
		assertThat(names(otherCase)).hasSize(3);
	}

	@Test
	void pagesAndSorts() throws Exception {
		String student = token(Role.STUDENT);
		saved("B", ResourceType.LAB, 3);
		saved("A", ResourceType.LAB, 1);
		saved("C", ResourceType.LAB, 2);

		assertThat(names(search("/api/resources", student))).containsExactly("A", "B", "C");
		assertThat(names(search("/api/resources", student, "sort", "quantity,desc"))).containsExactly("B", "C", "A");
		MvcTestResult second = search("/api/resources", student, "size", "2", "page", "1");
		assertThat(names(second)).containsExactly("C");
		assertThat(second).bodyJson().extractingPath("$.page").isEqualTo(1);
		assertThat(second).bodyJson().extractingPath("$.size").isEqualTo(2);
		assertThat(second).bodyJson().extractingPath("$.totalElements").isEqualTo(3);
		assertThat(second).bodyJson().extractingPath("$.totalPages").isEqualTo(2);
		assertThat(search("/api/resources", student, "size", "5000")).bodyJson()
				.extractingPath("$.size").isEqualTo(100);
	}

	@ParameterizedTest
	@CsvSource({ "sort,password", "type,ROOM", "page,2147483647", "keyword,a\u0000b" })
	void badQueryParameterIsBadRequest(String name, String value) {
		assertThat(search("/api/resources", token(Role.STUDENT), name, value)).hasStatus(400);
	}

	@ParameterizedTest
	@CsvSource(delimiter = '|', textBlock = """
			name        | "  "
			name        | null
			type        | null
			location    | ""
			capacity    | 0
			capacity    | -1
			quantity    | 0
			quantity    | -1
			quantity    | null
			""")
	void invalidFieldIsBadRequestAndNamed(String field, String value) {
		String json = body("Lab").replaceFirst("\"" + field + "\":(\"[^\"]*\"|\\d+)",
				"\"" + field + "\":" + value);

		MvcTestResult result = call(HttpMethod.POST, ADMIN_URI, token(Role.ADMIN), json);

		assertThat(result).hasStatus(400).bodyJson().hasPath("$.errors." + field);
	}

	@Test
	void overlongTextIsBadRequest() {
		String admin = token(Role.ADMIN);

		assertThat(call(HttpMethod.POST, ADMIN_URI, admin, body("x".repeat(101)))).hasStatus(400)
				.bodyJson().hasPath("$.errors.name");
		assertThat(call(HttpMethod.POST, ADMIN_URI, admin, body("Lab").replace("Bench", "x".repeat(1001))))
				.hasStatus(400).bodyJson().hasPath("$.errors.description");
	}

	@ParameterizedTest
	@ValueSource(strings = { "", "{", "{\"type\":\"ROOM\"}", "{\"type\":0}", "{\"quantity\":2.5}",
			"{\"quantity\":\"many\"}", "{\"quantity\":3000000000}" })
	void unreadableBodyIsBadRequestWithoutInternals(String json) {
		MvcTestResult result = call(HttpMethod.POST, ADMIN_URI, token(Role.ADMIN), json);

		assertThat(result).hasStatus(400);
		assertThat(result).bodyText().doesNotContain("Exception", "com.labslot", "SQL");
	}

	@Test
	void invalidStatusOrIdIsBadRequestAndUnknownIdIsNotFound() {
		String admin = token(Role.ADMIN);
		String missing = ADMIN_URI + "/" + UUID.randomUUID();

		assertThat(call(HttpMethod.PATCH, missing + "/status", admin, "{}")).hasStatus(400);
		assertThat(call(HttpMethod.PATCH, missing + "/status", admin, "{\"status\":\"GONE\"}")).hasStatus(400);
		assertThat(call(HttpMethod.GET, ADMIN_URI + "/not-a-uuid", admin, null)).hasStatus(400);
		assertThat(call(HttpMethod.GET, missing, admin, null)).hasStatus(404);
		assertThat(call(HttpMethod.PUT, missing, admin, body("Lab"))).hasStatus(404);
		assertThat(call(HttpMethod.PATCH, missing + "/status", admin, "{\"status\":\"ACTIVE\"}")).hasStatus(404);
		assertThat(call(HttpMethod.GET, "/api/resources/" + UUID.randomUUID(), admin, null)).hasStatus(404);
	}

	@ParameterizedTest
	@EnumSource(value = Role.class, names = { "STUDENT", "LECTURER" })
	void managementIsForbiddenToNonAdmins(Role role) {
		String token = token(role);
		Resource resource = saved("Lab", ResourceType.LAB, 1);
		String one = ADMIN_URI + "/" + resource.getId();

		assertThat(call(HttpMethod.GET, ADMIN_URI, token, null)).hasStatus(403);
		assertThat(call(HttpMethod.GET, one, token, null)).hasStatus(403);
		assertThat(call(HttpMethod.POST, ADMIN_URI, token, body("New"))).hasStatus(403);
		assertThat(call(HttpMethod.PUT, one, token, body("Changed"))).hasStatus(403);
		assertThat(call(HttpMethod.PATCH, one + "/status", token, "{\"status\":\"INACTIVE\"}")).hasStatus(403);

		entityManager.clear();
		Resource stored = resources.findById(resource.getId()).orElseThrow();
		assertThat(stored.getName()).isEqualTo("Lab");
		assertThat(stored.getStatus()).isEqualTo(ResourceStatus.ACTIVE);
	}

	@Test
	void everyEndpointNeedsAValidToken() {
		// Expiry and signature cases are covered by SecurityIntegrationTests.
		String tampered = token(Role.ADMIN) + "x";
		String one = "/" + UUID.randomUUID();

		for (String token : new String[] { null, "garbage", tampered }) {
			assertThat(call(HttpMethod.GET, "/api/resources", token, null)).hasStatus(401);
			assertThat(call(HttpMethod.GET, "/api/resources" + one, token, null)).hasStatus(401);
			assertThat(call(HttpMethod.GET, ADMIN_URI, token, null)).hasStatus(401);
			assertThat(call(HttpMethod.GET, ADMIN_URI + one, token, null)).hasStatus(401);
			assertThat(call(HttpMethod.POST, ADMIN_URI, token, body("Lab"))).hasStatus(401);
			assertThat(call(HttpMethod.PUT, ADMIN_URI + one, token, body("Lab"))).hasStatus(401);
			assertThat(call(HttpMethod.PATCH, ADMIN_URI + one + "/status", token, "{}")).hasStatus(401);
		}
	}

	@Test
	void migrationIsApplied() {
		assertThat(jdbc.queryForObject("SELECT success FROM flyway_schema_history WHERE version = '2'",
				Boolean.class)).isTrue();
		assertThat(jdbc.queryForList("SELECT indexname FROM pg_indexes WHERE tablename = 'resources'", String.class))
				.contains("resources_type_idx", "resources_status_idx", "resources_location_idx");
	}

	@ParameterizedTest
	@CsvSource({ "resources_capacity_check,LAB,0,1", "resources_quantity_check,LAB,1,0",
			"resources_type_check,ROOM,1,1" })
	void databaseRejectsInvalidRows(String constraint, String type, int capacity, int quantity) {
		assertThatThrownBy(() -> jdbc.update("""
				INSERT INTO resources (id, name, type, location, capacity, quantity, status, created_at, updated_at)
				VALUES (gen_random_uuid(), 'x', ?, 'x', ?, ?, 'ACTIVE', now(), now())
				""", type, capacity, quantity))
				.isInstanceOf(DataIntegrityViolationException.class)
				.hasMessageContaining(constraint);
	}
}
