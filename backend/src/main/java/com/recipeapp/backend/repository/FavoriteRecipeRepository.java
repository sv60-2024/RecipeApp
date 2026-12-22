package com.recipeapp.backend.repository;

import com.recipeapp.backend.domain.FavoriteRecipe;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface FavoriteRecipeRepository extends JpaRepository<FavoriteRecipe, Long> {

    boolean existsByUser_UsernameAndRecipe_Id(String username, Long recipeId);

    Optional<FavoriteRecipe> findByUser_UsernameAndRecipe_Id(
            String username,
            Long recipeId
    );

    @EntityGraph(attributePaths = {
            "recipe",
            "recipe.author",
            "recipe.ingredients",
            "recipe.ingredients.ingredient"
    })
    List<FavoriteRecipe> findAllByUser_UsernameOrderByCreatedAtDesc(String username);

    @Modifying
    @Query("delete from FavoriteRecipe f where f.recipe.id = :recipeId")
    int deleteAllByRecipeId(@Param("recipeId") Long recipeId);
}