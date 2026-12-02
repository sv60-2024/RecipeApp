package com.recipeapp.backend.controller;

import com.recipeapp.backend.dto.HomePageResponse;
import com.recipeapp.backend.dto.IngredientAmountResponse;
import com.recipeapp.backend.service.HomeRecipeService;

import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/home")
public class HomeRecipeController {

    private final HomeRecipeService homeRecipeService;

    public HomeRecipeController(HomeRecipeService homeRecipeService) {
        this.homeRecipeService = homeRecipeService;
    }

    @GetMapping("/popular")
    public ResponseEntity<HomePageResponse> getPopularRecipes() {
        HomePageResponse response = homeRecipeService.getPopularRecipes();

        return ResponseEntity.ok(response);
    }

    @GetMapping("/latest")
    public ResponseEntity<HomePageResponse> getLatestRecipes() {
        HomePageResponse response = homeRecipeService.getLatestRecipes();

        return ResponseEntity.ok(response);
    }

    @GetMapping("/cookable")
    public ResponseEntity<HomePageResponse> getCookableRecipes(
            Authentication authentication
    ) {
        HomePageResponse response =
                homeRecipeService.getCookableRecipes(authentication.getName());

        return ResponseEntity.ok(response);
    }

    @GetMapping("/inventory")
    public ResponseEntity<List<IngredientAmountResponse>> getAvailableIngredients(
            Authentication authentication
    ) {
        List<IngredientAmountResponse> response =
                homeRecipeService.getAvailableIngredients(authentication.getName());

        return ResponseEntity.ok(response);
    }
}
