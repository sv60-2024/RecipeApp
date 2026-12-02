package com.recipeapp.backend.dto;

import java.time.LocalDate;
import java.util.List;

public class HomePageResponse {

    private List<HomeRecipeCardResponse> recipes;
    private LocalDate ratingMonth;

    public HomePageResponse() {
    }

    public HomePageResponse(
            List<HomeRecipeCardResponse> recipes,
            LocalDate ratingMonth
    ) {
        this.recipes = recipes;
        this.ratingMonth = ratingMonth;
    }

    public List<HomeRecipeCardResponse> getRecipes() {
        return recipes;
    }

    public void setRecipes(List<HomeRecipeCardResponse> recipes) {
        this.recipes = recipes;
    }

    public LocalDate getRatingMonth() {
        return ratingMonth;
    }

    public void setRatingMonth(LocalDate ratingMonth) {
        this.ratingMonth = ratingMonth;
    }
}
