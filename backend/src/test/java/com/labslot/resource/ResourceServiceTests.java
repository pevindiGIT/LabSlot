package com.labslot.resource;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.web.server.ResponseStatusException;

class ResourceServiceTests {

	private final ResourceRepository resources = mock(ResourceRepository.class);

	private final ResourceService service = new ResourceService(resources);

	private final UUID id = UUID.randomUUID();

	private static Resource resource() {
		return new Resource("Lab", null, ResourceType.LAB, "Block A", 30, 1);
	}

	private static ResourceRequest request() {
		return new ResourceRequest(" Scope ", "  ", ResourceType.EQUIPMENT, " Block B ", null, 5);
	}

	@Test
	void createsAnActiveResourceWithTrimmedText() {
		when(resources.saveAndFlush(any(Resource.class))).thenAnswer(call -> call.getArgument(0));

		ResourceResponse response = service.create(request());

		assertThat(response.name()).isEqualTo("Scope");
		assertThat(response.location()).isEqualTo("Block B");
		assertThat(response.description()).isNull();
		assertThat(response.status()).isEqualTo(ResourceStatus.ACTIVE);
	}

	@Test
	void updatesDetailsAndKeepsStatus() {
		Resource resource = resource();
		resource.setStatus(ResourceStatus.INACTIVE);
		when(resources.findById(id)).thenReturn(Optional.of(resource));

		ResourceResponse response = service.update(id, request());

		assertThat(response.name()).isEqualTo("Scope");
		assertThat(response.capacity()).isNull();
		assertThat(response.status()).isEqualTo(ResourceStatus.INACTIVE);
		verify(resources).flush();
	}

	@Test
	void changesStatusAndHidesInactiveFromBrowsing() {
		when(resources.findById(id)).thenReturn(Optional.of(resource()));

		assertThat(service.getActive(id).status()).isEqualTo(ResourceStatus.ACTIVE);
		assertThat(service.setStatus(id, ResourceStatus.INACTIVE).status()).isEqualTo(ResourceStatus.INACTIVE);
		assertThatThrownBy(() -> service.getActive(id)).isInstanceOf(ResourceNotFoundException.class);
		assertThat(service.get(id).status()).isEqualTo(ResourceStatus.INACTIVE);
	}

	@Test
	void missingResourceIsNotFound() {
		assertThatThrownBy(() -> service.get(id)).isInstanceOf(ResourceNotFoundException.class);
		assertThatThrownBy(() -> service.getActive(id)).isInstanceOf(ResourceNotFoundException.class);
		assertThatThrownBy(() -> service.update(id, request())).isInstanceOf(ResourceNotFoundException.class);
		assertThatThrownBy(() -> service.setStatus(id, ResourceStatus.ACTIVE))
				.isInstanceOf(ResourceNotFoundException.class);
	}

	@Test
	@SuppressWarnings("unchecked")
	void addsIdAsTieBreakerToTheSort() {
		when(resources.findAll(any(Specification.class), any(Pageable.class)))
				.thenReturn(new PageImpl<>(List.of(resource())));

		service.search(null, null, null, null, PageRequest.of(1, 5, Sort.by(Sort.Order.desc("quantity"))));

		ArgumentCaptor<Pageable> used = ArgumentCaptor.forClass(Pageable.class);
		verify(resources).findAll(any(Specification.class), used.capture());
		assertThat(used.getValue())
				.isEqualTo(PageRequest.of(1, 5, Sort.by(Sort.Order.desc("quantity"), Sort.Order.asc("id"))));
	}

	@Test
	void rejectsUnknownSortAndOversizedPageBeforeQuerying() {
		assertThatThrownBy(() -> service.search(null, null, null, null, PageRequest.of(0, 5, Sort.by("password"))))
				.isInstanceOf(ResponseStatusException.class);
		assertThatThrownBy(() -> service.search(null, null, null, null, PageRequest.of(Integer.MAX_VALUE, 100)))
				.isInstanceOf(ResponseStatusException.class);
		verifyNoInteractions(resources);
	}
}
