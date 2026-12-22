package com.recipeapp.backend.repository;

import com.recipeapp.backend.domain.RecipeStep;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface RecipeStepRepository extends JpaRepository<RecipeStep, Long> {

    List<RecipeStep> findByRecipeIdOrderByStepOrderAsc(Long recipeId);

    void deleteByRecipeId(Long recipeId);
}