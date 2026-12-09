package com.recipeapp.backend.controller;

import com.recipeapp.backend.dto.RecipeOriginRequest;
import com.recipeapp.backend.dto.RecipeOriginResponse;
import com.recipeapp.backend.service.RecipeOriginService;

import jakarta.validation.Valid;

import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/recipes")
public class RecipeOriginController {

    private final RecipeOriginService recipeOriginService;

    public RecipeOriginController(RecipeOriginService recipeOriginService) {
        this.recipeOriginService = recipeOriginService;
    }

    @GetMapping("/{id}/origin")
    public ResponseEntity<RecipeOriginResponse> getOrigin(
            @PathVariable Long id
    ) {
        return ResponseEntity.ok(recipeOriginService.getOrigin(id));
    }

    @PutMapping("/{id}/origin")
    public ResponseEntity<RecipeOriginResponse> setOrigin(
            @PathVariable Long id,
            @Valid @RequestBody RecipeOriginRequest request,
            Authentication authentication
    ) {
        return ResponseEntity.ok(
                recipeOriginService.setOrigin(id, request, authentication.getName())
        );
    }
}
