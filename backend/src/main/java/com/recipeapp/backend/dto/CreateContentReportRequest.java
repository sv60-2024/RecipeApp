package com.recipeapp.backend.dto;

import com.recipeapp.backend.domain.ContentReport.TargetType;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

public record CreateContentReportRequest(
        @NotNull TargetType targetType,
        @NotNull @Positive Long targetId,
        @NotBlank @Size(max = 2000) String reason
) {}
