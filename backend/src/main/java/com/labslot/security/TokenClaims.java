package com.labslot.security;

import com.labslot.user.Role;

/** Identity carried by a verified token. The role is informational: authorization uses the database. */
public record TokenClaims(String email, Role role) {
}
