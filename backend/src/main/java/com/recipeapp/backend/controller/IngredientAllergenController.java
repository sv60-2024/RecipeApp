package com.recipeapp.backend.controller;

import com.recipeapp.backend.dto.IngredientAllergensRequest;
import com.recipeapp.backend.dto.IngredientAllergensResponse;
import com.recipeapp.backend.service.IngredientAllergenService;

import jakarta.validation.Valid;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api")
public class IngredientAllergenController {

    private final IngredientAllergenService ingredientAllergenService;

    public IngredientAllergenController(IngredientAllergenService ingredientAllergenService) {
        this.ingredientAllergenService = ingredientAllergenService;
    }

    @GetMapping("/ingredients/{id}/allergens")
    public ResponseEntity<IngredientAllergensResponse> getAllergens(
            @PathVariable Long id
    ) {
        return ResponseEntity.ok(ingredientAllergenService.getAllergens(id));
    }

    @PutMapping("/admin/ingredients/{id}/allergens")
    public ResponseEntity<IngredientAllergensResponse> setAllergens(
            @PathVariable Long id,
            @Valid @RequestBody IngredientAllergensRequest request
    ) {
        return ResponseEntity.ok(ingredientAllergenService.setAllergens(id, request));
    }
}
