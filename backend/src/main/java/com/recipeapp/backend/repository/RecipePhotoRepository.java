package com.recipeapp.backend.repository;

import com.recipeapp.backend.domain.RecipePhoto;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface RecipePhotoRepository extends JpaRepository<RecipePhoto, Long> {

    List<RecipePhoto> findByRecipeIdAndRecipeStepIsNullOrderByIdAsc(Long recipeId);

    List<RecipePhoto> findByRecipeStepIdOrderByIdAsc(Long recipeStepId);

    List<RecipePhoto> findByRecipeId(Long recipeId);

    Optional<RecipePhoto> findByRecipeIdAndMainPhotoTrue(Long recipeId);

    boolean existsByRecipeIdAndMainPhotoTrue(Long recipeId);
}