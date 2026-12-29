package com.labslot.security;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.nio.charset.StandardCharsets;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneOffset;
import java.time.temporal.ChronoUnit;
import java.util.Base64;

import javax.crypto.spec.SecretKeySpec;

import com.labslot.user.Role;
import com.labslot.user.User;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.JwsHeader;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.security.oauth2.jwt.JwtException;
import org.springframework.security.oauth2.jwt.NimbusJwtEncoder;

class JwtServiceTests {

	private static final String SECRET = "unit-test-secret-0123456789-abcdefgh";

	private static final Duration HOUR = Duration.ofMinutes(60);

	private static final Instant NOW = Instant.now().truncatedTo(ChronoUnit.SECONDS);

	private final User user = new User("Ada", "ada@example.com", "hash", Role.STUDENT);

	private static JwtService serviceAt(Instant instant) {
		return new JwtService(SECRET, HOUR, Clock.fixed(instant, ZoneOffset.UTC));
	}

	private static String encode(String part) {
		return Base64.getUrlEncoder().withoutPadding().encodeToString(part.getBytes(StandardCharsets.UTF_8));
	}

	@Test
	void roundTripsEmailAndRole() {
		JwtService service = serviceAt(NOW);

		assertThat(service.parse(service.generateToken(user)))
				.isEqualTo(new TokenClaims("ada@example.com", Role.STUDENT));
	}

	@Test
	void expiresAfterSixtyMinutes() {
		String token = serviceAt(NOW).generateToken(user);

		assertThat(serviceAt(NOW.plus(HOUR).minusSeconds(1)).parse(token)).isNotNull();
		assertThatThrownBy(() -> serviceAt(NOW.plus(HOUR).plusSeconds(1)).parse(token))
				.isInstanceOf(JwtException.class);
	}

	@Test
	void rejectsTokenSignedWithAnotherSecret() {
		String token = new JwtService("another-secret-0123456789-abcdefghij", HOUR).generateToken(user);

		assertThatThrownBy(() -> serviceAt(NOW).parse(token)).isInstanceOf(JwtException.class);
	}

	@Test
	void rejectsTamperedPayload() {
		String[] parts = serviceAt(NOW).generateToken(user).split("\\.");
		String payload = new String(Base64.getUrlDecoder().decode(parts[1]), StandardCharsets.UTF_8)
				.replace("STUDENT", "ADMIN");

		String forged = parts[0] + "." + encode(payload) + "." + parts[2];

		assertThatThrownBy(() -> serviceAt(NOW).parse(forged)).isInstanceOf(JwtException.class);
	}

	@Test
	void rejectsUnsignedToken() {
		String unsigned = encode("{\"alg\":\"none\"}") + "."
				+ serviceAt(NOW).generateToken(user).split("\\.")[1] + ".";

		assertThatThrownBy(() -> serviceAt(NOW).parse(unsigned)).isInstanceOf(JwtException.class);
	}

	@Test
	void rejectsCorrectlySignedTokenWithoutExpiry() {
		NimbusJwtEncoder encoder = NimbusJwtEncoder
				.withSecretKey(new SecretKeySpec(SECRET.getBytes(StandardCharsets.UTF_8), "HmacSHA256"))
				.build();
		JwtClaimsSet claims = JwtClaimsSet.builder().issuer("labslot").subject("ada@example.com")
				.claim("role", "STUDENT").build();
		String token = encoder
				.encode(JwtEncoderParameters.from(JwsHeader.with(MacAlgorithm.HS256).build(), claims))
				.getTokenValue();

		assertThatThrownBy(() -> serviceAt(NOW).parse(token)).isInstanceOf(JwtException.class);
	}

	@ParameterizedTest
	@CsvSource({ "HS256, someone-else, STUDENT", "HS256, labslot, ROOT", "HS384, labslot, STUDENT" })
	void rejectsCorrectlySignedTokenWithWrongIssuerRoleOrAlgorithm(MacAlgorithm algorithm, String issuer,
			String role) {
		NimbusJwtEncoder encoder = NimbusJwtEncoder
				.withSecretKey(new SecretKeySpec((SECRET + SECRET).getBytes(StandardCharsets.UTF_8), 0,
						SECRET.length(), "HmacSHA256"))
				.build();
		if (algorithm != MacAlgorithm.HS256) {
			encoder = NimbusJwtEncoder
					.withSecretKey(new SecretKeySpec((SECRET + SECRET).getBytes(StandardCharsets.UTF_8), "HmacSHA384"))
					.algorithm(algorithm)
					.build();
		}
		JwtClaimsSet claims = JwtClaimsSet.builder().issuer(issuer).subject("ada@example.com")
				.claim("role", role).expiresAt(NOW.plus(HOUR)).build();
		String token = encoder.encode(JwtEncoderParameters.from(JwsHeader.with(algorithm).build(), claims))
				.getTokenValue();

		assertThatThrownBy(() -> serviceAt(NOW).parse(token)).isInstanceOf(JwtException.class);
	}

	@ParameterizedTest
	@ValueSource(strings = { "", "not-a-token", "a.b.c" })
	void rejectsMalformedToken(String token) {
		assertThatThrownBy(() -> serviceAt(NOW).parse(token))
				.isInstanceOf(JwtException.class);
	}

	@ParameterizedTest
	@ValueSource(strings = { "", "   ", "too-short" })
	void refusesMissingOrShortSecret(String secret) {
		assertThatThrownBy(() -> new JwtService(secret, HOUR)).isInstanceOf(IllegalStateException.class)
				.hasMessageContaining("JWT_SECRET");
	}
}
