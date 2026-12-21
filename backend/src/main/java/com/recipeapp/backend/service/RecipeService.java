package com.recipeapp.backend.service;

import com.recipeapp.backend.domain.Ingredient;
import com.recipeapp.backend.domain.Recipe;
import com.recipeapp.backend.domain.RecipeIngredient;
import com.recipeapp.backend.domain.User;
import com.recipeapp.backend.dto.IngredientAmountResponse;
import com.recipeapp.backend.dto.RecipeIngredientRequest;
import com.recipeapp.backend.dto.RecipeRequest;
import com.recipeapp.backend.dto.RecipeSummaryResponse;
import com.recipeapp.backend.repository.IngredientRepository;
import com.recipeapp.backend.repository.RecipeRepository;
import com.recipeapp.backend.repository.UserRepository;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

@Service
public class RecipeService {

    private final RecipeRepository recipeRepository;
    private final IngredientRepository ingredientRepository;
    private final UserRepository userRepository;

    public RecipeService(
            RecipeRepository recipeRepository,
            IngredientRepository ingredientRepository,
            UserRepository userRepository
    ) {
        this.recipeRepository = recipeRepository;
        this.ingredientRepository = ingredientRepository;
        this.userRepository = userRepository;
    }

    @Transactional
    public RecipeSummaryResponse createRecipe(
            RecipeRequest request,
            String username
    ) {
        User author = userRepository.findByUsername(username)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.UNAUTHORIZED,
                        "User not found"
                ));

        if (!author.isEnabled()) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Account is not activated"
            );
        }

        if (recipeRepository.findByAuthor_UsernameAndName(
                username,
                request.getName().trim()
        ).isPresent()) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "You already have a recipe with this name"
            );
        }

        Recipe recipe = new Recipe(
                request.getName().trim(),
                request.getDescription().trim(),
                author,
                request.getPreparationMinutes(),
                request.getServings(),
                Instant.now()
        );

        Set<Long> ingredientIds = new HashSet<>();

        for (RecipeIngredientRequest item : request.getIngredients()) {
            if (!ingredientIds.add(item.getIngredientId())) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Duplicate ingredient in recipe"
                );
            }

            Ingredient ingredient = ingredientRepository
                    .findById(item.getIngredientId())
                    .orElseThrow(() -> new ResponseStatusException(
                            HttpStatus.NOT_FOUND,
                            "Ingredient not found: " + item.getIngredientId()
                    ));

            recipe.addIngredient(
                    ingredient,
                    item.getQuantity(),
                    item.getUnit()
            );
        }

        Recipe savedRecipe = recipeRepository.save(recipe);
        return toResponse(savedRecipe);
    }

    @Transactional(readOnly = true)
    public RecipeSummaryResponse getRecipe(Long id) {
        Recipe recipe = recipeRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Recipe not found"
                ));

        return toResponse(recipe);
    }

    @Transactional(readOnly = true)
    public List<RecipeSummaryResponse> getRecipesByAuthor(String username) {
        if (!userRepository.existsByUsername(username)) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "User not found"
            );
        }

        return recipeRepository.findAllByAuthorUsername(username)
                .stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional
    public RecipeSummaryResponse updateRecipe(
            Long id,
            RecipeRequest request,
            String username
    ) {
        Recipe recipe = recipeRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Recipe not found"
                ));

        if (!recipe.getAuthor().getUsername().equals(username)) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "You can only edit your own recipes"
            );
        }

        String newName = request.getName().trim();

        recipeRepository.findByAuthor_UsernameAndName(username, newName)
                .ifPresent(existing -> {
                    if (!existing.getId().equals(id)) {
                        throw new ResponseStatusException(
                                HttpStatus.CONFLICT,
                                "You already have a recipe with this name"
                        );
                    }
                });

        Set<Long> ingredientIds = new HashSet<>();

        for (RecipeIngredientRequest item : request.getIngredients()) {
            if (!ingredientIds.add(item.getIngredientId())) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Duplicate ingredient in recipe"
                );
            }

            if (!ingredientRepository.existsById(item.getIngredientId())) {
                throw new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Ingredient not found: " + item.getIngredientId()
                );
            }
        }

        recipe.setName(newName);
        recipe.setDescription(request.getDescription().trim());
        recipe.setPreparationMinutes(request.getPreparationMinutes());
        recipe.setServings(request.getServings());

        recipe.clearIngredients();

        for (RecipeIngredientRequest item : request.getIngredients()) {
            Ingredient ingredient = ingredientRepository
                    .findById(item.getIngredientId())
                    .orElseThrow(() -> new ResponseStatusException(
                            HttpStatus.NOT_FOUND,
                            "Ingredient not found: " + item.getIngredientId()
                    ));

            recipe.addIngredient(
                    ingredient,
                    item.getQuantity(),
                    item.getUnit()
            );
        }

        Recipe savedRecipe = recipeRepository.save(recipe);
        return toResponse(savedRecipe);
    }

    @Transactional
    public void deleteRecipe(Long id, String username) {
        Recipe recipe = recipeRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Recipe not found"
                ));

        if (!recipe.getAuthor().getUsername().equals(username)) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "You can only delete your own recipes"
            );
        }

        recipeRepository.delete(recipe);
    }

    private RecipeSummaryResponse toResponse(Recipe recipe) {
        List<IngredientAmountResponse> ingredients =
                recipe.getIngredients()
                        .stream()
                        .map(this::toIngredientResponse)
                        .toList();

        return new RecipeSummaryResponse(
                recipe.getId(),
                recipe.getName(),
                recipe.getDescription(),
                recipe.getAuthor().getUsername(),
                recipe.getPreparationMinutes(),
                recipe.getServings(),
                recipe.getPublishedAt(),
                ingredients
        );
    }

    private IngredientAmountResponse toIngredientResponse(
            RecipeIngredient ingredient
    ) {
        return new IngredientAmountResponse(
                ingredient.getIngredient().getId(),
                ingredient.getIngredient().getName(),
                ingredient.getQuantity(),
                ingredient.getUnit().getSymbol()
        );
    }
}