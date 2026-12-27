package com.labslot.security;

import com.labslot.user.Role;

/** The principal of an authenticated request, loaded from the database. */
public record AuthenticatedUser(Long id, String email, Role role) {
}
