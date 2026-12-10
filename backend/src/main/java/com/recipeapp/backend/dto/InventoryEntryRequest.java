package com.recipeapp.backend.dto;

import com.recipeapp.backend.domain.QuantityUnit;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.time.LocalDate;

public record InventoryEntryRequest(
        @NotNull @Positive Long ingredientId,
        @Size(max = 255) String brand,
        @Positive @Digits(integer = 13, fraction = 6) BigDecimal quantity,
        QuantityUnit unit,
        LocalDate expiresOn
) {}
