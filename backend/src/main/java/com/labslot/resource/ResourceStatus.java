package com.labslot.resource;

import com.fasterxml.jackson.annotation.JsonCreator;

public enum ResourceStatus {
	ACTIVE, INACTIVE;

	/** Accepts names only; Jackson would otherwise also accept ordinals. */
	@JsonCreator
	static ResourceStatus fromName(String name) {
		return valueOf(name);
	}
}
