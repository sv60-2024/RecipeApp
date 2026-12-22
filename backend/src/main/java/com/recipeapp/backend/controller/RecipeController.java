package com.recipeapp.backend.controller;

import com.recipeapp.backend.dto.RecipeRequest;
import com.recipeapp.backend.dto.RecipeSummaryResponse;
import com.recipeapp.backend.service.RecipeService;

import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/recipes")
public class RecipeController {

    private final RecipeService recipeService;

    public RecipeController(RecipeService recipeService) {
        this.recipeService = recipeService;
    }

    @PostMapping
    public ResponseEntity<RecipeSummaryResponse> createRecipe(
            @Valid @RequestBody RecipeRequest request,
            Authentication authentication
    ) {
        RecipeSummaryResponse response = recipeService.createRecipe(
                request,
                authentication.getName()
        );

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(response);
    }

    @GetMapping("/author/{username}")
    public ResponseEntity<List<RecipeSummaryResponse>> getRecipesByAuthor(
            @PathVariable String username
    ) {
        List<RecipeSummaryResponse> recipes =
                recipeService.getRecipesByAuthor(username);

        return ResponseEntity.ok(recipes);
    }

    @GetMapping("/{id}/modifications")
    public ResponseEntity<List<RecipeSummaryResponse>> getRecipeModifications(
            @PathVariable Long id
    ) {
        List<RecipeSummaryResponse> modifications =
                recipeService.getRecipeModifications(id);

        return ResponseEntity.ok(modifications);
    }

    @GetMapping("/{id}")
    public ResponseEntity<RecipeSummaryResponse> getRecipe(
            @PathVariable Long id
    ) {
        RecipeSummaryResponse response = recipeService.getRecipe(id);

        return ResponseEntity.ok(response);
    }

    @PutMapping("/{id}")
    public ResponseEntity<RecipeSummaryResponse> updateRecipe(
            @PathVariable Long id,
            @Valid @RequestBody RecipeRequest request,
            Authentication authentication
    ) {
        RecipeSummaryResponse response = recipeService.updateRecipe(
                id,
                request,
                authentication.getName()
        );

        return ResponseEntity.ok(response);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteRecipe(
            @PathVariable Long id,
            Authentication authentication
    ) {
        recipeService.deleteRecipe(
                id,
                authentication.getName()
        );

        return ResponseEntity.noContent().build();
    }
}