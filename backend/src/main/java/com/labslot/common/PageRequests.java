package com.labslot.common;

import java.util.ArrayList;
import java.util.List;
import java.util.Set;

import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

public final class PageRequests {

	private PageRequests() {
	}

	/** Rejects input that would otherwise fail inside the query, and makes the order stable across pages. */
	public static Pageable checked(Pageable pageable, Set<String> sortable) {
		if (pageable.getOffset() > Integer.MAX_VALUE) {
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Page number is too large");
		}
		List<Sort.Order> orders = new ArrayList<>();
		for (Sort.Order order : pageable.getSort()) {
			if (!sortable.contains(order.getProperty())) {
				throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
						"Sorting is supported only by: " + String.join(", ", sortable.stream().sorted().toList()));
			}
			orders.add(new Sort.Order(order.getDirection(), order.getProperty()));
		}
		orders.add(Sort.Order.asc("id"));
		return PageRequest.of(pageable.getPageNumber(), pageable.getPageSize(), Sort.by(orders));
	}
}
