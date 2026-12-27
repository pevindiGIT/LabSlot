package com.labslot.health;

import static org.assertj.core.api.Assertions.assertThat;

import com.labslot.config.SecurityConfig;
import com.labslot.security.JwtService;
import com.labslot.user.UserRepository;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.security.autoconfigure.UserDetailsServiceAutoConfiguration;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.assertj.MockMvcTester;

@WebMvcTest(controllers = HealthController.class, excludeAutoConfiguration = UserDetailsServiceAutoConfiguration.class)
@Import(SecurityConfig.class)
class HealthControllerTests {

	@Autowired
	private MockMvcTester mvc;

	@MockitoBean
	private JwtService jwtService;

	@MockitoBean
	private UserRepository users;

	@Test
	void reportsStatusAndApplicationName() {
		assertThat(mvc.get().uri("/api/health"))
				.hasStatusOk()
				.bodyJson()
				.isStrictlyEqualTo("""
						{"status":"UP","application":"LabSlot"}
						""");
	}
}
