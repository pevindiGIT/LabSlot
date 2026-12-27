package com.labslot.user;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

/** Emails are stored lower-cased; pass them lower-cased to the lookups. */
public interface UserRepository extends JpaRepository<User, Long> {

	Optional<User> findByEmail(String email);

	boolean existsByEmail(String email);
}
