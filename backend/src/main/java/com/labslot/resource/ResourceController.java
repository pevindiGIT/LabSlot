package com.labslot.resource;

import java.util.UUID;

import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/** Browsing for any signed-in user; only ACTIVE resources are visible here. */
@RestController
@RequestMapping("/api/resources")
public class ResourceController {

	private final ResourceService resources;

	public ResourceController(ResourceService resources) {
		this.resources = resources;
	}

	@GetMapping
	public ResourcePage list(@RequestParam(required = false) ResourceType type,
			@RequestParam(required = false) String location, @RequestParam(required = false) String keyword,
			@PageableDefault(size = 20, sort = "name") Pageable pageable) {
		return resources.search(type, location, ResourceStatus.ACTIVE, keyword, pageable);
	}

	@GetMapping("/{id}")
	public ResourceResponse get(@PathVariable UUID id) {
		return resources.getActive(id);
	}
}
