package com.labslot.resource;

import java.net.URI;
import java.util.UUID;

import jakarta.validation.Valid;

import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/** ADMIN only: the security configuration guards /api/admin/**. */
@RestController
@RequestMapping("/api/admin/resources")
public class AdminResourceController {

	private final ResourceService resources;

	public AdminResourceController(ResourceService resources) {
		this.resources = resources;
	}

	@PostMapping
	public ResponseEntity<ResourceResponse> create(@Valid @RequestBody ResourceRequest request) {
		ResourceResponse created = resources.create(request);
		return ResponseEntity.created(URI.create("/api/admin/resources/" + created.id())).body(created);
	}

	@PutMapping("/{id}")
	public ResourceResponse update(@PathVariable UUID id, @Valid @RequestBody ResourceRequest request) {
		return resources.update(id, request);
	}

	@PatchMapping("/{id}/status")
	public ResourceResponse setStatus(@PathVariable UUID id, @Valid @RequestBody ResourceStatusRequest request) {
		return resources.setStatus(id, request.status());
	}

	@GetMapping
	public ResourcePage list(@RequestParam(required = false) ResourceType type,
			@RequestParam(required = false) String location, @RequestParam(required = false) ResourceStatus status,
			@RequestParam(required = false) String keyword,
			@PageableDefault(size = 20, sort = "name") Pageable pageable) {
		return resources.search(type, location, status, keyword, pageable);
	}

	@GetMapping("/{id}")
	public ResourceResponse get(@PathVariable UUID id) {
		return resources.get(id);
	}
}
