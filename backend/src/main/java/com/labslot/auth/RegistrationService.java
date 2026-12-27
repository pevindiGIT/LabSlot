package com.labslot.auth;

import com.labslot.user.Role;
import com.labslot.user.User;
import com.labslot.user.UserRepository;

import org.hibernate.exception.ConstraintViolationException;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class RegistrationService {

	private final UserRepository users;

	private final PasswordEncoder passwordEncoder;

	public RegistrationService(UserRepository users, PasswordEncoder passwordEncoder) {
		this.users = users;
		this.passwordEncoder = passwordEncoder;
	}

	@Transactional
	public UserResponse register(RegisterRequest request) {
		// Guards callers that bypass request validation.
		if (request.role() == Role.ADMIN) {
			throw new IllegalArgumentException("ADMIN accounts cannot be self-registered");
		}
		if (users.existsByEmail(request.email())) {
			throw new EmailAlreadyUsedException();
		}
		User user = new User(request.fullName(), request.email(), passwordEncoder.encode(request.password()),
				request.role());
		try {
			return UserResponse.from(users.saveAndFlush(user));
		}
		catch (DataIntegrityViolationException ex) {
			// Another request registered the same email after the check above.
			if (ex.getCause() instanceof ConstraintViolationException violation
					&& "users_email_key".equals(violation.getConstraintName())) {
				throw new EmailAlreadyUsedException();
			}
			throw ex;
		}
	}
}
