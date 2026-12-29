package com.labslot.resource;

import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.UUID;

import jakarta.persistence.criteria.Predicate;

import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
@Transactional(readOnly = true)
public class ResourceService {

	private static final Set<String> SORTABLE = Set.of("name", "type", "location", "capacity", "quantity", "status",
			"createdAt", "updatedAt");

	private final ResourceRepository resources;

	public ResourceService(ResourceRepository resources) {
		this.resources = resources;
	}

	@Transactional
	public ResourceResponse create(ResourceRequest request) {
		Resource resource = new Resource(request.name(), request.description(), request.type(), request.location(),
				request.capacity(), request.quantity());
		return ResourceResponse.from(resources.saveAndFlush(resource));
	}

	@Transactional
	public ResourceResponse update(UUID id, ResourceRequest request) {
		Resource resource = find(id);
		resource.update(request.name(), request.description(), request.type(), request.location(), request.capacity(),
				request.quantity());
		// Flushing first puts the new updatedAt in the response.
		resources.flush();
		return ResourceResponse.from(resource);
	}

	@Transactional
	public ResourceResponse setStatus(UUID id, ResourceStatus status) {
		Resource resource = find(id);
		resource.setStatus(status);
		resources.flush();
		return ResourceResponse.from(resource);
	}

	public ResourceResponse get(UUID id) {
		return ResourceResponse.from(find(id));
	}

	/** An inactive resource is reported as missing, so its existence is not revealed. */
	public ResourceResponse getActive(UUID id) {
		return resources.findById(id)
				.filter(resource -> resource.getStatus() == ResourceStatus.ACTIVE)
				.map(ResourceResponse::from)
				.orElseThrow(ResourceNotFoundException::new);
	}

	/** Null or blank filters are ignored. Location matches whole, keyword matches part of name or description. */
	public ResourcePage search(ResourceType type, String location, ResourceStatus status, String keyword,
			Pageable pageable) {
		Specification<Resource> filter = (root, query, cb) -> {
			List<Predicate> predicates = new ArrayList<>();
			if (type != null) {
				predicates.add(cb.equal(root.get("type"), type));
			}
			if (status != null) {
				predicates.add(cb.equal(root.get("status"), status));
			}
			if (hasText(location)) {
				predicates.add(cb.equal(cb.lower(root.get("location")), normalize(location)));
			}
			if (hasText(keyword)) {
				String pattern = "%" + normalize(keyword).replace("\\", "\\\\")
						.replace("%", "\\%")
						.replace("_", "\\_") + "%";
				predicates.add(cb.or(cb.like(cb.lower(root.get("name")), pattern, '\\'),
						cb.like(cb.lower(root.get("description")), pattern, '\\')));
			}
			return cb.and(predicates.toArray(Predicate[]::new));
		};
		return ResourcePage.from(resources.findAll(filter, checked(pageable)));
	}

	/** Rejects input that would otherwise fail inside the query, and makes the order stable across pages. */
	private static Pageable checked(Pageable pageable) {
		if (pageable.getOffset() > Integer.MAX_VALUE) {
			throw badRequest("Page number is too large");
		}
		List<Sort.Order> orders = new ArrayList<>();
		for (Sort.Order order : pageable.getSort()) {
			if (!SORTABLE.contains(order.getProperty())) {
				throw badRequest("Sorting is supported only by: " + String.join(", ", SORTABLE.stream().sorted().toList()));
			}
			orders.add(new Sort.Order(order.getDirection(), order.getProperty()));
		}
		orders.add(Sort.Order.asc("id"));
		return PageRequest.of(pageable.getPageNumber(), pageable.getPageSize(), Sort.by(orders));
	}

	private static boolean hasText(String value) {
		return value != null && !value.isBlank();
	}

	private static String normalize(String filter) {
		if (filter.indexOf('\0') >= 0) {
			throw badRequest("Filter contains an invalid character");
		}
		return filter.strip().toLowerCase(Locale.ROOT);
	}

	private static ResponseStatusException badRequest(String reason) {
		return new ResponseStatusException(HttpStatus.BAD_REQUEST, reason);
	}

	private Resource find(UUID id) {
		return resources.findById(id).orElseThrow(ResourceNotFoundException::new);
	}
}
