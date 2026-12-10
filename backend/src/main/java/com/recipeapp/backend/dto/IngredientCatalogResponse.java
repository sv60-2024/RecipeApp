package com.recipeapp.backend.dto;

import com.recipeapp.backend.domain.Ingredient;
import com.recipeapp.backend.domain.IngredientType;
import com.recipeapp.backend.domain.QuantityUnit;

public record IngredientCatalogResponse(Long id, String name, String category, QuantityUnit unit, IngredientType type) {
    public static IngredientCatalogResponse from(Ingredient ingredient) {
        var category = ingredient.getCategory();
        return new IngredientCatalogResponse(ingredient.getId(), ingredient.getName(),
                category == null ? null : category.getName(), ingredient.getDefaultUnit(), ingredient.getType());
    }
}
