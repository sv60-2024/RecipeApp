package com.recipeapp.backend.controller;

import com.recipeapp.backend.dto.RecipeSummaryResponse;
import com.recipeapp.backend.service.FavoriteRecipeService;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/recipes/favorites")
public class FavoriteRecipeController {

    private final FavoriteRecipeService favoriteRecipeService;

    public FavoriteRecipeController(FavoriteRecipeService favoriteRecipeService) {
        this.favoriteRecipeService = favoriteRecipeService;
    }

    @GetMapping
    public ResponseEntity<List<RecipeSummaryResponse>> getMyFavorites(
            Authentication authentication
    ) {
        List<RecipeSummaryResponse> favorites =
                favoriteRecipeService.getMyFavorites(authentication.getName());

        return ResponseEntity.ok(favorites);
    }

    @PostMapping("/{recipeId}")
    public ResponseEntity<Void> addFavorite(
            @PathVariable Long recipeId,
            Authentication authentication
    ) {
        favoriteRecipeService.addFavorite(
                recipeId,
                authentication.getName()
        );

        return ResponseEntity.status(HttpStatus.CREATED).build();
    }

    @DeleteMapping("/{recipeId}")
    public ResponseEntity<Void> removeFavorite(
            @PathVariable Long recipeId,
            Authentication authentication
    ) {
        favoriteRecipeService.removeFavorite(
                recipeId,
                authentication.getName()
        );

        return ResponseEntity.noContent().build();
    }

    @GetMapping("/{recipeId}/status")
    public ResponseEntity<Map<String, Boolean>> isFavorite(
            @PathVariable Long recipeId,
            Authentication authentication
    ) {
        boolean favorite = favoriteRecipeService.isFavorite(
                recipeId,
                authentication.getName()
        );

        return ResponseEntity.ok(Map.of("favorite", favorite));
    }
}