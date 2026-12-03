package com.recipeapp.backend.service;

import com.recipeapp.backend.domain.InventoryEntry;
import com.recipeapp.backend.domain.QuantityUnit;
import com.recipeapp.backend.domain.Recipe;
import com.recipeapp.backend.domain.RecipeIngredient;
import com.recipeapp.backend.domain.User;
import com.recipeapp.backend.dto.HomePageResponse;
import com.recipeapp.backend.dto.HomeRecipeCardResponse;
import com.recipeapp.backend.dto.IngredientAmountResponse;
import com.recipeapp.backend.dto.RecipeSummaryResponse;
import com.recipeapp.backend.repository.InventoryRepository;
import com.recipeapp.backend.repository.RecipeRatingRepository;
import com.recipeapp.backend.repository.RecipeRepository;
import com.recipeapp.backend.repository.UserRepository;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.time.Clock;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
public class HomeRecipeService {

    private final RecipeRepository recipeRepository;
    private final RecipeRatingRepository recipeRatingRepository;
    private final InventoryRepository inventoryRepository;
    private final UserRepository userRepository;
    private final Clock clock;

    public HomeRecipeService(
            RecipeRepository recipeRepository,
            RecipeRatingRepository recipeRatingRepository,
            InventoryRepository inventoryRepository,
            UserRepository userRepository,
            Clock clock
    ) {
        this.recipeRepository = recipeRepository;
        this.recipeRatingRepository = recipeRatingRepository;
        this.inventoryRepository = inventoryRepository;
        this.userRepository = userRepository;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public HomePageResponse getPopularRecipes() {
        LocalDate currentMonthStart = LocalDate.now(clock).withDayOfMonth(1);
        LocalDate previousMonthStart = currentMonthStart.minusMonths(1);

        List<RecipeRatingRepository.Summary> ratingSummaries =
                recipeRatingRepository.summarize(
                        previousMonthStart.atStartOfDay(clock.getZone()).toInstant(),
                        currentMonthStart.atStartOfDay(clock.getZone()).toInstant()
                );

        Map<Long, RecipeRatingRepository.Summary> ratingsByRecipe = new HashMap<>();
        for (RecipeRatingRepository.Summary ratingSummary : ratingSummaries) {
            ratingsByRecipe.put(ratingSummary.getRecipeId(), ratingSummary);
        }

        List<HomeRecipeCardResponse> responses = new ArrayList<>();
        for (Recipe recipe : recipeRepository.findPublished(clock.instant())) {
            RecipeRatingRepository.Summary ratingSummary = ratingsByRecipe.get(recipe.getId());

            if (ratingSummary != null) {
                responses.add(new HomeRecipeCardResponse(
                        toResponse(recipe),
                        ratingSummary.getAverageRating(),
                        ratingSummary.getRatingCount()
                ));
            }
        }

        responses.sort(Comparator.comparing(HomeRecipeCardResponse::getAverageRating).reversed()
                .thenComparing(Comparator.comparingLong(HomeRecipeCardResponse::getRatingCount).reversed())
                .thenComparing(response -> response.getRecipe().getName(), String.CASE_INSENSITIVE_ORDER)
                .thenComparing(response -> response.getRecipe().getId()));

        return new HomePageResponse(responses, previousMonthStart);
    }

    @Transactional(readOnly = true)
    public HomePageResponse getLatestRecipes() {
        List<Recipe> recipes = recipeRepository.findPublished(clock.instant());

        return toPageResponse(recipes);
    }

    @Transactional(readOnly = true)
    public HomePageResponse getCookableRecipes(String username) {
        List<InventoryEntry> entries = getAvailableInventory(username);
        Map<StockKey, BigDecimal> availableAmounts = new HashMap<>();

        for (InventoryEntry entry : entries) {
            addAmount(availableAmounts, entry.getIngredient().getId(), entry.getQuantity(), entry.getUnit());
        }

        List<Recipe> matchingRecipes = new ArrayList<>();
        for (Recipe recipe : recipeRepository.findPublished(clock.instant())) {
            if (canCook(recipe, availableAmounts)) {
                matchingRecipes.add(recipe);
            }
        }

        return toPageResponse(matchingRecipes);
    }

    @Transactional(readOnly = true)
    public List<IngredientAmountResponse> getAvailableIngredients(String username) {
        List<IngredientAmountResponse> responses = new ArrayList<>();

        for (InventoryEntry entry : getAvailableInventory(username)) {
            responses.add(new IngredientAmountResponse(
                    entry.getIngredient().getId(),
                    entry.getIngredient().getName(),
                    entry.getQuantity(),
                    entry.getUnit().getSymbol()
            ));
        }

        return responses;
    }

    private List<InventoryEntry> getAvailableInventory(String username) {
        User user = userRepository.findByUsername(username)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.UNAUTHORIZED, "User not found"
                ));

        if (!user.isEnabled()) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN, "Account is not activated"
            );
        }

        return inventoryRepository.findAvailable(username, LocalDate.now(clock));
    }

    private boolean canCook(Recipe recipe, Map<StockKey, BigDecimal> availableAmounts) {
        if (recipe.getIngredients().isEmpty()) {
            return false;
        }

        Map<StockKey, BigDecimal> requiredAmounts = new HashMap<>();
        for (RecipeIngredient ingredient : recipe.getIngredients()) {
            if (ingredient.getQuantity().signum() <= 0) {
                return false;
            }

            addAmount(requiredAmounts, ingredient.getIngredient().getId(),
                    ingredient.getQuantity(), ingredient.getUnit());
        }

        for (Map.Entry<StockKey, BigDecimal> requirement : requiredAmounts.entrySet()) {
            BigDecimal available = availableAmounts.getOrDefault(requirement.getKey(), BigDecimal.ZERO);

            if (available.compareTo(requirement.getValue()) < 0) {
                return false;
            }
        }

        return true;
    }

    // The dimension prevents comparing grams with millilitres of the same ingredient.
    private record StockKey(Long ingredientId, String dimension) {
    }

    private void addAmount(
            Map<StockKey, BigDecimal> amounts,
            Long ingredientId,
            BigDecimal quantity,
            QuantityUnit unit
    ) {
        StockKey key = new StockKey(ingredientId, unit.getDimension());

        amounts.merge(key, unit.toBase(quantity), BigDecimal::add);
    }

    private HomePageResponse toPageResponse(List<Recipe> recipes) {
        List<HomeRecipeCardResponse> responses = new ArrayList<>();

        for (Recipe recipe : recipes) {
            responses.add(new HomeRecipeCardResponse(toResponse(recipe), null, 0));
        }

        return new HomePageResponse(responses, null);
    }

    private RecipeSummaryResponse toResponse(Recipe recipe) {
        List<IngredientAmountResponse> ingredients = new ArrayList<>();

        for (RecipeIngredient ingredient : recipe.getIngredients()) {
            ingredients.add(new IngredientAmountResponse(
                    ingredient.getIngredient().getId(),
                    ingredient.getIngredient().getName(),
                    ingredient.getQuantity(),
                    ingredient.getUnit().getSymbol()
            ));
        }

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
}
