package com.recipeapp.backend.repository;

import com.recipeapp.backend.domain.Recipe;
import com.recipeapp.backend.domain.RecipeRating;
import com.recipeapp.backend.domain.User;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.Instant;
import java.util.List;

public interface RecipeRatingRepository extends JpaRepository<RecipeRating, Long> {

    interface Summary {
        Long getRecipeId();
        Double getAverageRating();
        Long getRatingCount();
    }

    @Query("""
        select rr.recipe.id as recipeId, avg(rr.value) as averageRating, count(rr) as ratingCount
        from RecipeRating rr where rr.ratedAt >= :start and rr.ratedAt < :end
        group by rr.recipe.id
        """)
    List<Summary> summarize(
            @Param("start") Instant start,
            @Param("end") Instant end
    );

    boolean existsByRecipeAndUser(Recipe recipe, User user);

    @Modifying
    @Query("delete from RecipeRating rr where rr.recipe.id = :recipeId")
    int deleteAllByRecipeId(@Param("recipeId") Long recipeId);
}