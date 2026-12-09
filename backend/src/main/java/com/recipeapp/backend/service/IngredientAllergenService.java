package com.recipeapp.backend.service;

import com.recipeapp.backend.domain.Allergen;
import com.recipeapp.backend.domain.Ingredient;
import com.recipeapp.backend.dto.CatalogItemResponse;
import com.recipeapp.backend.dto.IngredientAllergensRequest;
import com.recipeapp.backend.dto.IngredientAllergensResponse;
import com.recipeapp.backend.repository.AllergenRepository;
import com.recipeapp.backend.repository.IngredientRepository;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.Comparator;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

@Service
public class IngredientAllergenService {

    private final IngredientRepository ingredientRepository;
    private final AllergenRepository allergenRepository;

    public IngredientAllergenService(
            IngredientRepository ingredientRepository,
            AllergenRepository allergenRepository
    ) {
        this.ingredientRepository = ingredientRepository;
        this.allergenRepository = allergenRepository;
    }

    @Transactional(readOnly = true)
    public IngredientAllergensResponse getAllergens(Long ingredientId) {
        return toResponse(findIngredient(ingredientId));
    }

    @Transactional
    public IngredientAllergensResponse setAllergens(
            Long ingredientId,
            IngredientAllergensRequest request
    ) {

        Ingredient ingredient = findIngredient(ingredientId);

        Set<Long> ids = new HashSet<>(request.getAllergenIds());
        List<Allergen> allergens = allergenRepository.findAllById(ids);

        if (allergens.size() != ids.size()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Unknown allergen id");
        }

        ingredient.setAllergens(new HashSet<>(allergens));

        return toResponse(ingredientRepository.save(ingredient));
    }

    private Ingredient findIngredient(Long ingredientId) {
        return ingredientRepository.findById(ingredientId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Ingredient not found"
                ));
    }

    private IngredientAllergensResponse toResponse(Ingredient ingredient) {

        List<CatalogItemResponse> allergens = ingredient.getAllergens()
                .stream()
                .sorted(Comparator.comparing(Allergen::getId))
                .map(allergen -> new CatalogItemResponse(
                        allergen.getId(), allergen.getName(), allergen.getDescription()
                ))
                .toList();

        return new IngredientAllergensResponse(ingredient.getId(), ingredient.getName(), allergens);
    }
}
