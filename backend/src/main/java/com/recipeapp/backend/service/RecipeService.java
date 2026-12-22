package com.recipeapp.backend.service;

import com.recipeapp.backend.domain.Ingredient;
import com.recipeapp.backend.domain.Recipe;
import com.recipeapp.backend.domain.RecipeIngredient;
import com.recipeapp.backend.domain.User;
import com.recipeapp.backend.dto.IngredientAmountResponse;
import com.recipeapp.backend.dto.RecipeIngredientRequest;
import com.recipeapp.backend.dto.RecipeRequest;
import com.recipeapp.backend.dto.RecipeSummaryResponse;
import com.recipeapp.backend.repository.FavoriteRecipeRepository;
import com.recipeapp.backend.repository.IngredientRepository;
import com.recipeapp.backend.repository.RecipeRatingRepository;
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
    private final FavoriteRecipeRepository favoriteRecipeRepository;
    private final RecipeRatingRepository recipeRatingRepository;

    public RecipeService(
            RecipeRepository recipeRepository,
            IngredientRepository ingredientRepository,
            UserRepository userRepository,
            FavoriteRecipeRepository favoriteRecipeRepository,
            RecipeRatingRepository recipeRatingRepository
    ) {
        this.recipeRepository = recipeRepository;
        this.ingredientRepository = ingredientRepository;
        this.userRepository = userRepository;
        this.favoriteRecipeRepository = favoriteRecipeRepository;
        this.recipeRatingRepository = recipeRatingRepository;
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

        Recipe originalRecipe = null;

        if (request.getOriginalRecipeId() != null) {
            originalRecipe = recipeRepository
                    .findById(request.getOriginalRecipeId())
                    .orElseThrow(() -> new ResponseStatusException(
                            HttpStatus.NOT_FOUND,
                            "Original recipe not found"
                    ));
        }

        if (originalRecipe == null
                && request.getModificationExplanation() != null
                && !request.getModificationExplanation().isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Modification explanation requires an original recipe"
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

        recipe.setOriginalRecipe(originalRecipe);

        if (originalRecipe != null) {
            recipe.setModificationExplanation(
                    normalizeExplanation(request.getModificationExplanation())
            );
        }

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

    @Transactional(readOnly = true)
    public List<RecipeSummaryResponse> getRecipeModifications(Long recipeId) {
        if (!recipeRepository.existsById(recipeId)) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Recipe not found"
            );
        }

        return recipeRepository
                .findModificationsByOriginalRecipeId(recipeId)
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

        if (request.getOriginalRecipeId() != null) {
            Long existingOriginalId = recipe.getOriginalRecipe() == null
                    ? null
                    : recipe.getOriginalRecipe().getId();

            if (!request.getOriginalRecipeId().equals(existingOriginalId)) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Original recipe cannot be changed when editing"
                );
            }
        }

        if (recipe.getOriginalRecipe() == null
                && request.getModificationExplanation() != null
                && !request.getModificationExplanation().isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Modification explanation requires an original recipe"
            );
        }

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

        if (recipe.getOriginalRecipe() != null
                && request.getModificationExplanation() != null) {
            recipe.setModificationExplanation(
                    normalizeExplanation(request.getModificationExplanation())
            );
        }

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

        if (recipeRepository.existsByOriginalRecipe_Id(id)) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Cannot delete a recipe that has modifications"
            );
        }

        favoriteRecipeRepository.deleteAllByRecipeId(id);

        recipeRatingRepository.deleteAllByRecipeId(id);

        recipeRepository.delete(recipe);
    }

    private RecipeSummaryResponse toResponse(Recipe recipe) {
        List<IngredientAmountResponse> ingredients =
                recipe.getIngredients()
                        .stream()
                        .map(this::toIngredientResponse)
                        .toList();

        RecipeSummaryResponse response = new RecipeSummaryResponse(
                recipe.getId(),
                recipe.getName(),
                recipe.getDescription(),
                recipe.getAuthor().getUsername(),
                recipe.getPreparationMinutes(),
                recipe.getServings(),
                recipe.getPublishedAt(),
                ingredients
        );

        if (recipe.getOriginalRecipe() != null) {
            response.setOriginalRecipeId(
                    recipe.getOriginalRecipe().getId()
            );

            response.setOriginalRecipeName(
                    recipe.getOriginalRecipe().getName()
            );

            response.setModificationExplanation(
                    recipe.getModificationExplanation()
            );
        }

        return response;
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

    private String normalizeExplanation(String explanation) {
        if (explanation == null || explanation.isBlank()) {
            return null;
        }

        return explanation.trim();
    }
}