package com.recipeapp.backend.repository;

import com.recipeapp.backend.domain.*;
import org.springframework.data.jpa.repository.*;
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
    List<Summary> summarize(@Param("start") Instant start, @Param("end") Instant end);
    boolean existsByRecipeAndUser(Recipe recipe, User user);
}
