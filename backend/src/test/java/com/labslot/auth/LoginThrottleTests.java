package com.labslot.auth;

import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import java.time.Clock;
import java.time.Instant;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

class LoginThrottleTests {

	private static final Instant START = Instant.parse("2027-01-01T10:00:00Z");

	private final Clock clock = mock(Clock.class);

	private final LoginThrottle throttle = new LoginThrottle(clock);

	@BeforeEach
	void setTime() {
		when(clock.instant()).thenReturn(START);
	}

	private void use(int times) {
		for (int i = 0; i < times; i++) {
			throttle.attempt("a@b.test", "1.1.1.1");
		}
	}

	@Test
	void refusesTheSixthAttemptUntilTheWindowEnds() {
		use(LoginThrottle.LIMIT);
		assertThatThrownBy(() -> use(1)).isInstanceOf(LoginThrottle.TooManyAttemptsException.class);
		when(clock.instant()).thenReturn(START.plus(LoginThrottle.WINDOW).minusSeconds(1));
		assertThatThrownBy(() -> use(1)).isInstanceOf(LoginThrottle.TooManyAttemptsException.class);

		when(clock.instant()).thenReturn(START.plus(LoginThrottle.WINDOW));

		assertThatCode(() -> use(1)).doesNotThrowAnyException();
	}

	@Test
	void countsEachEmailAndAddressSeparately() {
		use(LoginThrottle.LIMIT);

		assertThatCode(() -> throttle.attempt("other@b.test", "1.1.1.1")).doesNotThrowAnyException();
		assertThatCode(() -> throttle.attempt("a@b.test", "2.2.2.2")).doesNotThrowAnyException();
	}

	@Test
	void successClearsTheCount() {
		use(LoginThrottle.LIMIT);
		throttle.succeeded("a@b.test", "1.1.1.1");

		assertThatCode(() -> use(LoginThrottle.LIMIT)).doesNotThrowAnyException();
	}
}
