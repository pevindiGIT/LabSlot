package com.labslot.resource;

import jakarta.validation.constraints.NotNull;

public record ResourceStatusRequest(@NotNull ResourceStatus status) {
}
