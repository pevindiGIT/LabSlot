package com.labslot;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.security.autoconfigure.UserDetailsServiceAutoConfiguration;

// Excluded: it would create a default user and log its password.
@SpringBootApplication(exclude = UserDetailsServiceAutoConfiguration.class)
public class LabSlotApplication {

	public static void main(String[] args) {
		SpringApplication.run(LabSlotApplication.class, args);
	}

}
