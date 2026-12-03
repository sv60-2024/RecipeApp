package com.recipeapp.backend.repository;

import com.recipeapp.backend.domain.Recipe;
import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;
import java.time.Instant;
import java.util.List;
import java.util.Optional;

public interface RecipeRepository extends JpaRepository<Recipe, Long> {
    @EntityGraph(attributePaths = {"author", "ingredients", "ingredients.ingredient"})
    @Query("select distinct r from Recipe r where r.publishedAt <= :now order by r.publishedAt desc, r.id asc")
    List<Recipe> findPublished(@Param("now") Instant now);

    Optional<Recipe> findByAuthor_UsernameAndName(String username, String name);
}
