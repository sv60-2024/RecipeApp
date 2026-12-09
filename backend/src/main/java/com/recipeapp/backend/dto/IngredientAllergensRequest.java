package com.recipeapp.backend.dto;

import jakarta.validation.constraints.NotNull;

import java.util.List;

public class IngredientAllergensRequest {

    @NotNull
    private List<@NotNull Long> allergenIds;

    public IngredientAllergensRequest() {
    }

    public List<Long> getAllergenIds() {
        return allergenIds;
    }

    public void setAllergenIds(List<Long> allergenIds) {
        this.allergenIds = allergenIds;
    }
}
