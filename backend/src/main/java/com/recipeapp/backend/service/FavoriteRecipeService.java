package com.recipeapp.backend.service;

import com.recipeapp.backend.domain.FavoriteRecipe;
import com.recipeapp.backend.domain.Recipe;
import com.recipeapp.backend.domain.RecipeIngredient;
import com.recipeapp.backend.domain.User;
import com.recipeapp.backend.dto.IngredientAmountResponse;
import com.recipeapp.backend.dto.RecipeSummaryResponse;
import com.recipeapp.backend.repository.FavoriteRecipeRepository;
import com.recipeapp.backend.repository.RecipeRepository;
import com.recipeapp.backend.repository.UserRepository;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@Service
public class FavoriteRecipeService {

    private final FavoriteRecipeRepository favoriteRecipeRepository;
    private final RecipeRepository recipeRepository;
    private final UserRepository userRepository;

    public FavoriteRecipeService(
            FavoriteRecipeRepository favoriteRecipeRepository,
            RecipeRepository recipeRepository,
            UserRepository userRepository
    ) {
        this.favoriteRecipeRepository = favoriteRecipeRepository;
        this.recipeRepository = recipeRepository;
        this.userRepository = userRepository;
    }

    @Transactional
    public void addFavorite(Long recipeId, String username) {
        User user = userRepository.findByUsername(username)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.UNAUTHORIZED,
                        "User not found"
                ));

        Recipe recipe = recipeRepository.findById(recipeId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Recipe not found"
                ));

        if (favoriteRecipeRepository.existsByUser_UsernameAndRecipe_Id(
                username,
                recipeId
        )) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Recipe is already in favorites"
            );
        }

        FavoriteRecipe favorite = new FavoriteRecipe(user, recipe);

        favoriteRecipeRepository.save(favorite);
    }

    @Transactional
    public void removeFavorite(Long recipeId, String username) {
        FavoriteRecipe favorite = favoriteRecipeRepository
                .findByUser_UsernameAndRecipe_Id(username, recipeId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Recipe is not in favorites"
                ));

        favoriteRecipeRepository.delete(favorite);
    }

    @Transactional(readOnly = true)
    public List<RecipeSummaryResponse> getMyFavorites(String username) {
        if (!userRepository.existsByUsername(username)) {
            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "User not found"
            );
        }

        return favoriteRecipeRepository
                .findAllByUser_UsernameOrderByCreatedAtDesc(username)
                .stream()
                .map(favorite -> toResponse(favorite.getRecipe()))
                .toList();
    }

    @Transactional(readOnly = true)
    public boolean isFavorite(Long recipeId, String username) {
        if (!userRepository.existsByUsername(username)) {
            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "User not found"
            );
        }

        if (!recipeRepository.existsById(recipeId)) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Recipe not found"
            );
        }

        return favoriteRecipeRepository.existsByUser_UsernameAndRecipe_Id(
                username,
                recipeId
        );
    }

    private RecipeSummaryResponse toResponse(Recipe recipe) {
        List<IngredientAmountResponse> ingredients = recipe.getIngredients()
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