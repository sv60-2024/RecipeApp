package com.recipeapp.backend.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record ContentReportDecisionRequest(
        @NotNull Decision decision,
        @Size(max = 2000) String reason,
        Boolean removeContent
) {
    public enum Decision { ACCEPT, REJECT }
}
