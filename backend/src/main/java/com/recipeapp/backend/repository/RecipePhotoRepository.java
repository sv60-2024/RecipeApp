package com.recipeapp.backend.repository;

import com.recipeapp.backend.domain.RecipePhoto;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;

import java.util.List;
import java.util.Optional;

public interface RecipePhotoRepository extends JpaRepository<RecipePhoto, Long> {

    List<RecipePhoto> findByRecipeIdAndRecipeStepIsNullOrderByIdAsc(Long recipeId);

    List<RecipePhoto> findByRecipeStepIdOrderByIdAsc(Long recipeStepId);

    List<RecipePhoto> findByRecipeId(Long recipeId);

    Optional<RecipePhoto> findByRecipeIdAndMainPhotoTrue(Long recipeId);

    boolean existsByRecipeIdAndMainPhotoTrue(Long recipeId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    Optional<RecipePhoto> findForUpdateById(Long id);
}
