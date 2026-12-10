package com.recipeapp.backend.dto;

import com.recipeapp.backend.domain.InventoryEntry;
import com.recipeapp.backend.domain.QuantityUnit;
import java.math.BigDecimal;
import java.time.LocalDate;

public record InventoryEntryResponse(
        Long id, IngredientCatalogResponse ingredient, String brand,
        BigDecimal quantity, QuantityUnit unit, LocalDate expiresOn
) {
    public static InventoryEntryResponse from(InventoryEntry entry) {
        return new InventoryEntryResponse(entry.getId(), IngredientCatalogResponse.from(entry.getIngredient()),
                entry.getBrand(), entry.getQuantity(), entry.getUnit(), entry.getExpiresOn());
    }
}
