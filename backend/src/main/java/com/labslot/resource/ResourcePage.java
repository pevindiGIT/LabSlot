package com.labslot.resource;

import java.util.List;

import org.springframework.data.domain.Page;

public record ResourcePage(List<ResourceResponse> content, int page, int size, long totalElements, int totalPages) {

	static ResourcePage from(Page<Resource> page) {
		return new ResourcePage(page.map(ResourceResponse::from).getContent(), page.getNumber(), page.getSize(),
				page.getTotalElements(), page.getTotalPages());
	}
}
