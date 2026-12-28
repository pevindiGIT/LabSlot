package com.labslot.security;

import java.nio.charset.StandardCharsets;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.Arrays;

import javax.crypto.SecretKey;
import javax.crypto.spec.SecretKeySpec;

import com.labslot.user.Role;
import com.labslot.user.User;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.BadJwtException;
import org.springframework.security.oauth2.jwt.JwsHeader;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.security.oauth2.jwt.JwtException;
import org.springframework.security.oauth2.jwt.JwtTimestampValidator;
import org.springframework.security.oauth2.jwt.NimbusJwtDecoder;
import org.springframework.security.oauth2.jwt.NimbusJwtEncoder;
import org.springframework.stereotype.Service;

/** Issues and verifies HS256-signed access tokens. */
@Service
public class JwtService {

	private static final String ISSUER = "labslot";

	private static final String ROLE_CLAIM = "role";

	private static final int MIN_SECRET_BYTES = 32;

	private final JwtEncoder encoder;

	private final NimbusJwtDecoder decoder;

	private final Duration expiration;

	private final Clock clock;

	@Autowired
	public JwtService(@Value("${labslot.jwt.secret}") String secret,
			@Value("${labslot.jwt.expiration}") Duration expiration) {
		this(secret, expiration, Clock.systemUTC());
	}

	JwtService(String secret, Duration expiration, Clock clock) {
		SecretKey key = signingKey(secret);
		this.encoder = NimbusJwtEncoder.withSecretKey(key).build();
		this.decoder = NimbusJwtDecoder.withSecretKey(key).macAlgorithm(MacAlgorithm.HS256).build();
		JwtTimestampValidator timestamps = new JwtTimestampValidator(Duration.ZERO);
		timestamps.setClock(clock);
		this.decoder.setJwtValidator(timestamps);
		this.expiration = expiration;
		this.clock = clock;
	}

	private static SecretKey signingKey(String secret) {
		byte[] bytes = secret.getBytes(StandardCharsets.UTF_8);
		// The messages must never include the secret.
		if (secret.isBlank() || bytes.length < MIN_SECRET_BYTES) {
			throw new IllegalStateException(
					"JWT_SECRET must be set to a random value of at least " + MIN_SECRET_BYTES + " bytes");
		}
		SecretKey key = new SecretKeySpec(bytes, "HmacSHA256");
		Arrays.fill(bytes, (byte) 0);
		return key;
	}

	/** How long a new token stays valid. */
	public Duration expiration() {
		return expiration;
	}

	public String generateToken(User user) {
		Instant now = clock.instant();
		JwtClaimsSet claims = JwtClaimsSet.builder()
				.issuer(ISSUER)
				.subject(user.getEmail())
				.claim(ROLE_CLAIM, user.getRole().name())
				.issuedAt(now)
				.expiresAt(now.plus(expiration))
				.build();
		JwsHeader header = JwsHeader.with(MacAlgorithm.HS256).build();
		return encoder.encode(JwtEncoderParameters.from(header, claims)).getTokenValue();
	}

	/**
	 * Verifies the signature, expiry and required claims.
	 * @throws JwtException if the token is not acceptable
	 */
	public TokenClaims parse(String token) {
		Jwt jwt = decoder.decode(token);
		String email = jwt.getSubject();
		String role = jwt.getClaimAsString(ROLE_CLAIM);
		if (jwt.getExpiresAt() == null || email == null || role == null
				|| !ISSUER.equals(jwt.getClaimAsString("iss"))) {
			throw new BadJwtException("Missing or unexpected claims");
		}
		try {
			return new TokenClaims(email, Role.valueOf(role));
		}
		catch (IllegalArgumentException ex) {
			throw new BadJwtException("Unknown role claim");
		}
	}
}
