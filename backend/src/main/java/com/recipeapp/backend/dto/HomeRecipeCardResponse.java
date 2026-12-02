package com.recipeapp.backend.dto;

public class HomeRecipeCardResponse {

    private RecipeSummaryResponse recipe;
    private Double averageRating;
    private long ratingCount;

    public HomeRecipeCardResponse() {
    }

    public HomeRecipeCardResponse(
            RecipeSummaryResponse recipe,
            Double averageRating,
            long ratingCount
    ) {
        this.recipe = recipe;
        this.averageRating = averageRating;
        this.ratingCount = ratingCount;
    }

    public RecipeSummaryResponse getRecipe() {
        return recipe;
    }

    public void setRecipe(RecipeSummaryResponse recipe) {
        this.recipe = recipe;
    }

    public Double getAverageRating() {
        return averageRating;
    }

    public void setAverageRating(Double averageRating) {
        this.averageRating = averageRating;
    }

    public long getRatingCount() {
        return ratingCount;
    }

    public void setRatingCount(long ratingCount) {
        this.ratingCount = ratingCount;
    }
}
