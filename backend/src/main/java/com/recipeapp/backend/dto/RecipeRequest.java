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
    private List<RecipeStepRequest> steps;

    private Long mealTypeId;

    private Long dishTypeId;

    private Long dietTypeId;

    @Size(max = 100)
    private String originCountry;

    @Size(max = 100)
    private String originRegion;

    @Size(max = 100)
    private String originCity;

    @Size(max = 2000)
    private String story;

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

    public Long getMealTypeId() {
        return mealTypeId;
    }

    public void setMealTypeId(Long mealTypeId) {
        this.mealTypeId = mealTypeId;
    }

    public Long getDishTypeId() {
        return dishTypeId;
    }

    public void setDishTypeId(Long dishTypeId) {
        this.dishTypeId = dishTypeId;
    }

    public Long getDietTypeId() {
        return dietTypeId;
    }

    public void setDietTypeId(Long dietTypeId) {
        this.dietTypeId = dietTypeId;
    }

    public String getOriginCountry() {
        return originCountry;
    }

    public void setOriginCountry(String originCountry) {
        this.originCountry = originCountry;
    }

    public String getOriginRegion() {
        return originRegion;
    }

    public void setOriginRegion(String originRegion) {
        this.originRegion = originRegion;
    }

    public String getOriginCity() {
        return originCity;
    }

    public void setOriginCity(String originCity) {
        this.originCity = originCity;
    }

    public String getStory() {
        return story;
    }

    public void setStory(String story) {
        this.story = story;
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