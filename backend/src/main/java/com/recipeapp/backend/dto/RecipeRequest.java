package com.recipeapp.backend.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.Size;

import java.util.ArrayList;
import java.util.List;

public class RecipeRequest {

    @NotBlank
    @Size(max = 255)
    private String name;

    @NotBlank
    @Size(max = 2000)
    private String description;

    @Min(1)
    private int preparationMinutes;

    @Min(1)
    private int servings;

    @Valid
    @NotEmpty
    private List<RecipeIngredientRequest> ingredients = new ArrayList<>();

    @Valid
    private List<RecipeStepRequest> steps = new ArrayList<>();

    private Long originalRecipeId;

    @Size(max = 2000)
    private String modificationExplanation;

    public RecipeRequest() {
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    public int getPreparationMinutes() {
        return preparationMinutes;
    }

    public void setPreparationMinutes(int preparationMinutes) {
        this.preparationMinutes = preparationMinutes;
    }

    public int getServings() {
        return servings;
    }

    public void setServings(int servings) {
        this.servings = servings;
    }

    public List<RecipeIngredientRequest> getIngredients() {
        return ingredients;
    }

    public void setIngredients(List<RecipeIngredientRequest> ingredients) {
        this.ingredients = ingredients;
    }

    public List<RecipeStepRequest> getSteps() {
        return steps;
    }

    public void setSteps(List<RecipeStepRequest> steps) {
        this.steps = steps;
    }

    public Long getOriginalRecipeId() {
        return originalRecipeId;
    }

    public void setOriginalRecipeId(Long originalRecipeId) {
        this.originalRecipeId = originalRecipeId;
    }

    public String getModificationExplanation() {
        return modificationExplanation;
    }

    public void setModificationExplanation(String modificationExplanation) {
        this.modificationExplanation = modificationExplanation;
    }
}