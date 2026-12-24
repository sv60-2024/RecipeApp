package com.recipeapp.backend.service;

import com.recipeapp.backend.domain.Ingredient;
import com.recipeapp.backend.domain.RecipeOrigin;
import com.recipeapp.backend.domain.Recipe;
import com.recipeapp.backend.domain.RecipeIngredient;
import com.recipeapp.backend.domain.RecipeStep;
import com.recipeapp.backend.domain.User;
import com.recipeapp.backend.dto.IngredientAmountResponse;
import com.recipeapp.backend.dto.RecipeIngredientRequest;
import com.recipeapp.backend.dto.RecipeRequest;
import com.recipeapp.backend.dto.RecipeStepRequest;
import com.recipeapp.backend.dto.RecipeStepResponse;
import com.recipeapp.backend.dto.RecipeSummaryResponse;
import com.recipeapp.backend.repository.FavoriteRecipeRepository;
import com.recipeapp.backend.repository.IngredientRepository;
import com.recipeapp.backend.repository.MealTypeRepository;
import com.recipeapp.backend.repository.DishTypeRepository;
import com.recipeapp.backend.repository.DietTypeRepository;
import com.recipeapp.backend.repository.RecipeRatingRepository;
import com.recipeapp.backend.repository.RecipeRepository;
import com.recipeapp.backend.repository.UserRepository;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.util.Comparator;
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
    private final RecipePhotoService recipePhotoService;
    private final MealTypeRepository mealTypeRepository;
    private final DishTypeRepository dishTypeRepository;
    private final DietTypeRepository dietTypeRepository;

    public RecipeService(
            RecipeRepository recipeRepository,
            IngredientRepository ingredientRepository,
            UserRepository userRepository,
            FavoriteRecipeRepository favoriteRecipeRepository,
            RecipeRatingRepository recipeRatingRepository,
            RecipePhotoService recipePhotoService,
            MealTypeRepository mealTypeRepository,
            DishTypeRepository dishTypeRepository,
            DietTypeRepository dietTypeRepository
    ) {
        this.recipeRepository = recipeRepository;
        this.ingredientRepository = ingredientRepository;
        this.userRepository = userRepository;
        this.favoriteRecipeRepository = favoriteRecipeRepository;
        this.recipeRatingRepository = recipeRatingRepository;
        this.recipePhotoService = recipePhotoService;
        this.mealTypeRepository = mealTypeRepository;
        this.dishTypeRepository = dishTypeRepository;
        this.dietTypeRepository = dietTypeRepository;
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

        validateSteps(request.getSteps());

        Recipe recipe = new Recipe(
                request.getName().trim(),
                request.getDescription().trim(),
                author,
                request.getPreparationMinutes(),
                request.getServings(),
                Instant.now()
        );

        recipe.setOriginalRecipe(originalRecipe);
        applyAdditionalFields(recipe, request);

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

        if (request.getSteps() != null) {
            for (RecipeStepRequest step : request.getSteps()) {
                recipe.addStep(
                        step.getStepOrder(),
                        step.getTitle().trim(),
                        step.getDescription().trim(),
                        step.getPreparationType(),
                        step.getDurationMinutes()
                );
            }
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

        validateSteps(request.getSteps());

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
        applyAdditionalFields(recipe, request);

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

        if (request.getSteps() != null) {
            recipePhotoService.deletePhotosForSteps(id);

            recipe.clearSteps();

            recipeRepository.flush();

            for (RecipeStepRequest step : request.getSteps()) {
                recipe.addStep(
                        step.getStepOrder(),
                        step.getTitle().trim(),
                        step.getDescription().trim(),
                        step.getPreparationType(),
                        step.getDurationMinutes()
                );
            }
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

        removeRecipe(recipe);
    }

    @Transactional
    public void removeReportedRecipe(Long id) {
        recipeRepository.findForUpdateById(id).ifPresent(this::removeRecipe);
    }

    private void removeRecipe(Recipe recipe) {
        Long id = recipe.getId();
        if (recipeRepository.existsByOriginalRecipe_Id(id)) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Cannot delete a recipe that has modifications"
            );
        }

        recipePhotoService.deletePhotosForRecipe(id);

        favoriteRecipeRepository.deleteAllByRecipeId(id);

        recipeRatingRepository.deleteAllByRecipeId(id);

        recipeRepository.delete(recipe);
    }

    private void applyAdditionalFields(Recipe recipe, RecipeRequest request) {
        if (request.getMealTypeId() != null) {
            recipe.setMealType(mealTypeRepository.findById(request.getMealTypeId())
                    .orElseThrow(() -> new ResponseStatusException(
                            HttpStatus.NOT_FOUND,
                            "Meal type not found: " + request.getMealTypeId()
                    )));
        }

        if (request.getDishTypeId() != null) {
            recipe.setDishType(dishTypeRepository.findById(request.getDishTypeId())
                    .orElseThrow(() -> new ResponseStatusException(
                            HttpStatus.NOT_FOUND,
                            "Dish type not found: " + request.getDishTypeId()
                    )));
        }

        if (request.getDietTypeId() != null) {
            recipe.setDietType(dietTypeRepository.findById(request.getDietTypeId())
                    .orElseThrow(() -> new ResponseStatusException(
                            HttpStatus.NOT_FOUND,
                            "Diet type not found: " + request.getDietTypeId()
                    )));
        }

        if (request.getStory() != null) {
            recipe.setStory(normalizeOptionalText(request.getStory()));
        }

        if (request.getOriginCountry() != null
                || request.getOriginRegion() != null
                || request.getOriginCity() != null) {
            RecipeOrigin previous = recipe.getOrigin();
            String country = request.getOriginCountry() == null
                    ? previous == null ? null : previous.getCountry()
                    : normalizeOptionalText(request.getOriginCountry());
            String region = request.getOriginRegion() == null
                    ? previous == null ? null : previous.getRegion()
                    : normalizeOptionalText(request.getOriginRegion());
            String city = request.getOriginCity() == null
                    ? previous == null ? null : previous.getCity()
                    : normalizeOptionalText(request.getOriginCity());
            Double latitude = previous == null ? null : previous.getLatitude();
            Double longitude = previous == null ? null : previous.getLongitude();

            if (country == null && region == null && city == null) {
                recipe.setOrigin(null);
            } else {
                recipe.setOrigin(new RecipeOrigin(
                        country, region, city, latitude, longitude
                ));
            }
        }
    }

    private String normalizeOptionalText(String text) {
        return text == null || text.isBlank() ? null : text.trim();
    }

    private void validateSteps(List<RecipeStepRequest> steps) {
        if (steps == null) {
            return;
        }

        Set<Integer> stepOrders = new HashSet<>();

        for (RecipeStepRequest step : steps) {
            if (step == null) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Recipe step cannot be null"
                );
            }

            if (step.getStepOrder() == null || step.getStepOrder() < 1) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Step order must be a positive number"
                );
            }

            if (!stepOrders.add(step.getStepOrder())) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Duplicate step order in recipe"
                );
            }

            if (step.getTitle() == null
                    || step.getTitle().isBlank()
                    || step.getTitle().length() > 255) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Step title must contain between 1 and 255 characters"
                );
            }

            if (step.getDescription() == null
                    || step.getDescription().isBlank()
                    || step.getDescription().length() > 2000) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Step description must contain between 1 and 2000 characters"
                );
            }

            if (step.getPreparationType() == null) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Preparation type is required"
                );
            }

            Integer duration = step.getDurationMinutes();

            if (step.getPreparationType().requiresDuration()
                    && (duration == null || duration < 1)) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Duration is required for preparation type "
                                + step.getPreparationType()
                );
            }

            if (duration != null && duration < 1) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Step duration must be greater than zero"
                );
            }
        }

        for (int order = 1; order <= steps.size(); order++) {
            if (!stepOrders.contains(order)) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Step orders must be consecutive starting from 1"
                );
            }
        }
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

        List<RecipeStepResponse> steps = recipe.getSteps()
                .stream()
                .sorted(Comparator.comparingInt(RecipeStep::getStepOrder))
                .map(this::toStepResponse)
                .toList();

        response.setSteps(steps);

        if (recipe.getMealType() != null) {
            response.setMealTypeId(recipe.getMealType().getId());
        }

        if (recipe.getDishType() != null) {
            response.setDishTypeId(recipe.getDishType().getId());
        }

        if (recipe.getDietType() != null) {
            response.setDietTypeId(recipe.getDietType().getId());
        }

        response.setStory(recipe.getStory());

        if (recipe.getOrigin() != null) {
            response.setOriginCountry(recipe.getOrigin().getCountry());
            response.setOriginRegion(recipe.getOrigin().getRegion());
            response.setOriginCity(recipe.getOrigin().getCity());
        }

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

    private RecipeStepResponse toStepResponse(RecipeStep step) {
        return new RecipeStepResponse(
                step.getId(),
                step.getStepOrder(),
                step.getTitle(),
                step.getDescription(),
                step.getPreparationType(),
                step.getDurationMinutes()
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

    private String normalizeExplanation(String explanation) {
        if (explanation == null || explanation.isBlank()) {
            return null;
        }

        return explanation.trim();
    }
}
