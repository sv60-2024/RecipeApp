package com.recipeapp.backend.dto;

import java.util.List;

public class IngredientAllergensResponse {

    private Long ingredientId;

    private String ingredientName;

    private List<CatalogItemResponse> allergens;

    public IngredientAllergensResponse() {
    }

    public IngredientAllergensResponse(
            Long ingredientId,
            String ingredientName,
            List<CatalogItemResponse> allergens
    ) {
        this.ingredientId = ingredientId;
        this.ingredientName = ingredientName;
        this.allergens = allergens;
    }

    public Long getIngredientId() {
        return ingredientId;
    }

    public String getIngredientName() {
        return ingredientName;
    }

    public List<CatalogItemResponse> getAllergens() {
        return allergens;
    }
}
