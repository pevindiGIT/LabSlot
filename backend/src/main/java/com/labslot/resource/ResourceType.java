package com.labslot.resource;

import com.fasterxml.jackson.annotation.JsonCreator;

public enum ResourceType {
	LAB, EQUIPMENT;

	/** Accepts names only; Jackson would otherwise also accept ordinals. */
	@JsonCreator
	static ResourceType fromName(String name) {
		return valueOf(name);
	}
}
