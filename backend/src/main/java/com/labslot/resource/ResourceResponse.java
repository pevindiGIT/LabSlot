package com.labslot.resource;

import java.time.Instant;
import java.util.UUID;

public record ResourceResponse(UUID id, String name, String description, ResourceType type, String location,
		Integer capacity, int quantity, ResourceStatus status, Instant createdAt, Instant updatedAt) {

	static ResourceResponse from(Resource resource) {
		return new ResourceResponse(resource.getId(), resource.getName(), resource.getDescription(),
				resource.getType(), resource.getLocation(), resource.getCapacity(), resource.getQuantity(),
				resource.getStatus(), resource.getCreatedAt(), resource.getUpdatedAt());
	}
}
