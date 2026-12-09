package com.recipeapp.backend.controller;

import com.recipeapp.backend.dto.MapRecipeResponse;
import com.recipeapp.backend.service.RecipeMapService;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/map")
public class RecipeMapController {

    private final RecipeMapService recipeMapService;

    public RecipeMapController(RecipeMapService recipeMapService) {
        this.recipeMapService = recipeMapService;
    }

    @GetMapping("/recipes")
    public ResponseEntity<List<MapRecipeResponse>> getRecipes(
            @RequestParam(defaultValue = "origin") String mode
    ) {
        return ResponseEntity.ok(recipeMapService.getRecipes(mode));
    }
}
