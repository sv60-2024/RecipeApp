package com.recipeapp.backend.service;

import com.recipeapp.backend.domain.Coordinates;
import com.recipeapp.backend.domain.Recipe;
import com.recipeapp.backend.domain.RecipeOrigin;
import com.recipeapp.backend.dto.RecipeOriginRequest;
import com.recipeapp.backend.dto.RecipeOriginResponse;
import com.recipeapp.backend.repository.RecipeRepository;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.Objects;
import java.util.stream.Collectors;
import java.util.stream.Stream;

@Service
public class RecipeOriginService {

    private final RecipeRepository recipeRepository;
    private final GeocodingService geocodingService;

    public RecipeOriginService(
            RecipeRepository recipeRepository,
            GeocodingService geocodingService
    ) {
        this.recipeRepository = recipeRepository;
        this.geocodingService = geocodingService;
    }

    @Transactional(readOnly = true)
    public RecipeOriginResponse getOrigin(Long recipeId) {
        return toResponse(findRecipe(recipeId));
    }

    @Transactional
    public RecipeOriginResponse setOrigin(
            Long recipeId,
            RecipeOriginRequest request,
            String username
    ) {

        Recipe recipe = findRecipe(recipeId);

        if (!recipe.getAuthor().getUsername().equals(username)) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN, "Only the author can change the recipe origin"
            );
        }

        String country = clean(request.getCountry());
        String region = clean(request.getRegion());
        String city = clean(request.getCity());

        // Bez države, regiona i grada poreklo se uklanja.
        if (country == null && region == null && city == null) {
            recipe.setOrigin(null);
            return toResponse(recipe);
        }

        // Od najužeg ka najširem mestu, npr. "Novi Sad, Vojvodina, Srbija".
        String place = Stream.of(city, region, country)
                .filter(Objects::nonNull)
                .collect(Collectors.joining(", "));

        Coordinates coordinates = geocodingService.geocode(place)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.BAD_REQUEST, "Origin location could not be found"
                ));

        recipe.setOrigin(new RecipeOrigin(
                country, region, city, coordinates.latitude(), coordinates.longitude()
        ));

        return toResponse(recipe);
    }

    private Recipe findRecipe(Long recipeId) {
        return recipeRepository.findById(recipeId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Recipe not found"
                ));
    }

    private RecipeOriginResponse toResponse(Recipe recipe) {

        RecipeOrigin origin = recipe.getOrigin();

        if (origin == null) {
            return new RecipeOriginResponse(recipe.getId(), null, null, null, null, null);
        }

        return new RecipeOriginResponse(
                recipe.getId(),
                origin.getCountry(),
                origin.getRegion(),
                origin.getCity(),
                origin.getLatitude(),
                origin.getLongitude()
        );
    }

    // Prazan tekst i razmaci znače "nije navedeno".
    private String clean(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }
}
