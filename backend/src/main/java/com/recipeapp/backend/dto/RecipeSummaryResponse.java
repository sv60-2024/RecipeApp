package com.recipeapp.backend.dto;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

public class RecipeSummaryResponse {

    private Long id;
    private String name;
    private String description;
    private String author;
    private int preparationMinutes;
    private int servings;
    private Instant publishedAt;
    private List<IngredientAmountResponse> ingredients;

    private List<RecipeStepResponse> steps = new ArrayList<>();

    private Long originalRecipeId;
    private String originalRecipeName;
    private String modificationExplanation;

    public RecipeSummaryResponse() {
    }

    public RecipeSummaryResponse(
            Long id,
            String name,
            String description,
            String author,
            int preparationMinutes,
            int servings,
            Instant publishedAt,
            List<IngredientAmountResponse> ingredients
    ) {
        this.id = id;
        this.name = name;
        this.description = description;
        this.author = author;
        this.preparationMinutes = preparationMinutes;
        this.servings = servings;
        this.publishedAt = publishedAt;
        this.ingredients = ingredients;
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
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

    public String getAuthor() {
        return author;
    }

    public void setAuthor(String author) {
        this.author = author;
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

    public Instant getPublishedAt() {
        return publishedAt;
    }

    public void setPublishedAt(Instant publishedAt) {
        this.publishedAt = publishedAt;
    }

    public List<IngredientAmountResponse> getIngredients() {
        return ingredients;
    }

    public void setIngredients(List<IngredientAmountResponse> ingredients) {
        this.ingredients = ingredients;
    }

    public List<RecipeStepResponse> getSteps() {
        return steps;
    }

    public void setSteps(List<RecipeStepResponse> steps) {
        this.steps = steps == null ? new ArrayList<>() : steps;
    }

    public Long getOriginalRecipeId() {
        return originalRecipeId;
    }

    public void setOriginalRecipeId(Long originalRecipeId) {
        this.originalRecipeId = originalRecipeId;
    }

    public String getOriginalRecipeName() {
        return originalRecipeName;
    }

    public void setOriginalRecipeName(String originalRecipeName) {
        this.originalRecipeName = originalRecipeName;
    }

    public String getModificationExplanation() {
        return modificationExplanation;
    }

    public void setModificationExplanation(String modificationExplanation) {
        this.modificationExplanation = modificationExplanation;
    }
}