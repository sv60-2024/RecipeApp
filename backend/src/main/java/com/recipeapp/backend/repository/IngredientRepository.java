package com.recipeapp.backend.repository;

import com.recipeapp.backend.domain.Ingredient;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface IngredientRepository extends JpaRepository<Ingredient, Long> {
    Optional<Ingredient> findByName(String name);

    @EntityGraph(attributePaths = "category")
    List<Ingredient> findByNameContainingIgnoreCaseOrderByNameAscIdAsc(String name);
}
