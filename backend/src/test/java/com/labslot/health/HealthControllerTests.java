package com.labslot.health;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.test.web.servlet.assertj.MockMvcTester;

@WebMvcTest(HealthController.class)
class HealthControllerTests {

	@Autowired
	private MockMvcTester mvc;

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
