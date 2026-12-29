package com.labslot.auth;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.stereotype.Component;
import org.springframework.web.ErrorResponseException;

/**
 * Slows password guessing: after five attempts for one email from one address, further attempts are refused
 * until fifteen minutes have passed since the first. A successful login clears the count.
 */
// shortcut: counts live in this process and see the proxy's address behind a reverse proxy; move to the proxy
// or a shared store when running more than one instance.
@Component
public class LoginThrottle {

	static final int LIMIT = 5;

	static final Duration WINDOW = Duration.ofMinutes(15);

	private static final int MAX_KEYS = 10_000;

	private record Attempts(int count, Instant since) {
	}

	private final Map<String, Attempts> attempts = new ConcurrentHashMap<>();

	private final Clock clock;

	@Autowired
	public LoginThrottle() {
		this(Clock.systemUTC());
	}

	LoginThrottle(Clock clock) {
		this.clock = clock;
	}

	/** Counts before the password is checked, so that parallel requests cannot exceed the limit. */
	public void attempt(String email, String address) {
		Instant now = clock.instant();
		if (attempts.size() >= MAX_KEYS) {
			attempts.values().removeIf(entry -> expired(entry, now));
			// Memory stays bounded even under a flood of made-up emails.
			if (attempts.size() >= MAX_KEYS) {
				attempts.clear();
			}
		}
		Attempts current = attempts.compute(key(email, address), (key, old) -> old == null || expired(old, now)
				? new Attempts(1, now)
				: new Attempts(Math.min(old.count() + 1, LIMIT + 1), old.since()));
		if (current.count() > LIMIT) {
			throw new TooManyAttemptsException(Duration.between(now, current.since().plus(WINDOW)));
		}
	}

	public void succeeded(String email, String address) {
		attempts.remove(key(email, address));
	}

	private static boolean expired(Attempts entry, Instant now) {
		return !now.isBefore(entry.since().plus(WINDOW));
	}

	private static String key(String email, String address) {
		return address + ' ' + email;
	}

	public static class TooManyAttemptsException extends ErrorResponseException {

		TooManyAttemptsException(Duration wait) {
			super(HttpStatus.TOO_MANY_REQUESTS, ProblemDetail.forStatusAndDetail(HttpStatus.TOO_MANY_REQUESTS,
					"Too many sign-in attempts. Try again later."), null);
			getHeaders().set(HttpHeaders.RETRY_AFTER, Long.toString(Math.max(1, wait.toSeconds())));
		}
	}
}
