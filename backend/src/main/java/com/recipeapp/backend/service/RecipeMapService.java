package com.recipeapp.backend.service;

import com.recipeapp.backend.domain.Coordinates;
import com.recipeapp.backend.domain.Recipe;
import com.recipeapp.backend.domain.RecipeOrigin;
import com.recipeapp.backend.dto.MapRecipeResponse;
import com.recipeapp.backend.repository.RecipeRatingRepository;
import com.recipeapp.backend.repository.RecipeRepository;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.util.*;
import java.util.function.Function;
import java.util.stream.Collectors;
import java.util.stream.Stream;

@Service
public class RecipeMapService {

    private final RecipeRepository recipeRepository;
    private final RecipeRatingRepository recipeRatingRepository;
    private final GeocodingService geocodingService;

    public RecipeMapService(
            RecipeRepository recipeRepository,
            RecipeRatingRepository recipeRatingRepository,
            GeocodingService geocodingService
    ) {
        this.recipeRepository = recipeRepository;
        this.recipeRatingRepository = recipeRatingRepository;
        this.geocodingService = geocodingService;
    }

    // mode = "origin": recepti na mestu porekla koje je naveo autor.
    // mode = "author-region": recepti na mestu regiona iz kog je autor.
    @Transactional(readOnly = true)
    public List<MapRecipeResponse> getRecipes(String mode) {

        Instant now = Instant.now();
        List<Recipe> recipes = recipeRepository.findPublished(now);

        // Prosečna ocena i broj ocena za svaki recept, za sve vreme.
        Map<Long, RecipeRatingRepository.Summary> ratings = recipeRatingRepository
                .summarize(Instant.EPOCH, now.plusSeconds(1))
                .stream()
                .collect(Collectors.toMap(RecipeRatingRepository.Summary::getRecipeId, Function.identity()));

        return switch (mode) {
            case "origin" -> byOrigin(recipes, ratings);
            case "author-region" -> byAuthorRegion(recipes, ratings);
            default -> throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Unknown map mode: " + mode
            );
        };
    }

    private List<MapRecipeResponse> byOrigin(
            List<Recipe> recipes,
            Map<Long, RecipeRatingRepository.Summary> ratings
    ) {

        List<MapRecipeResponse> result = new ArrayList<>();

        for (Recipe recipe : recipes) {
            RecipeOrigin origin = recipe.getOrigin();

            if (origin != null && origin.hasCoordinates()) {
                Coordinates point = new Coordinates(origin.getLatitude(), origin.getLongitude());
                result.add(toResponse(recipe, originLabel(origin), point, ratings));
            }
        }

        return result;
    }

    private List<MapRecipeResponse> byAuthorRegion(
            List<Recipe> recipes,
            Map<Long, RecipeRatingRepository.Summary> ratings
    ) {

        // Više autora može biti iz istog regiona, pa se svaki region traži samo jednom.
        Map<String, Optional<Coordinates>> regions = new HashMap<>();
        List<MapRecipeResponse> result = new ArrayList<>();

        for (Recipe recipe : recipes) {
            String region = recipe.getAuthor().getRegion();

            if (region == null || region.isBlank()) {
                continue;
            }

            regions.computeIfAbsent(region, this::findRegion)
                    .ifPresent(point -> result.add(toResponse(recipe, region, point, ratings)));
        }

        return result;
    }

    // Ako servis za geokodiranje trenutno ne radi, taj region se ovaj put preskače umesto da cela mapa padne.
    private Optional<Coordinates> findRegion(String region) {
        try {
            return geocodingService.geocode(region);
        } catch (ResponseStatusException e) {
            return Optional.empty();
        }
    }

    private MapRecipeResponse toResponse(
            Recipe recipe,
            String location,
            Coordinates point,
            Map<Long, RecipeRatingRepository.Summary> ratings
    ) {

        RecipeRatingRepository.Summary rating = ratings.get(recipe.getId());

        Double averageRating = rating == null
                ? null
                : Math.round(rating.getAverageRating() * 10) / 10.0;

        long ratingCount = rating == null ? 0 : rating.getRatingCount();

        return new MapRecipeResponse(
                recipe.getId(),
                recipe.getName(),
                recipe.getAuthor().getUsername(),
                location,
                point.latitude(),
                point.longitude(),
                averageRating,
                ratingCount
        );
    }

    // Npr. "Novi Sad, Srbija".
    private String originLabel(RecipeOrigin origin) {
        return Stream.of(origin.getCity(), origin.getRegion(), origin.getCountry())
                .filter(Objects::nonNull)
                .collect(Collectors.joining(", "));
    }
}
