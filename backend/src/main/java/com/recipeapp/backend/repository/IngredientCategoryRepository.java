package com.recipeapp.backend.repository;

import com.recipeapp.backend.domain.IngredientCategory;

import java.util.Optional;

public interface IngredientCategoryRepository extends CatalogRepository<IngredientCategory> {

    Optional<IngredientCategory> findByNameIgnoreCase(String name);
}
