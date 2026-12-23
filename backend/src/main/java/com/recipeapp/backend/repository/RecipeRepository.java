package com.recipeapp.backend.repository;

import com.recipeapp.backend.domain.Recipe;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

public interface RecipeRepository extends JpaRepository<Recipe, Long> {

    @EntityGraph(attributePaths = {"author", "ingredients", "ingredients.ingredient"})
    @Query("select distinct r from Recipe r where r.publishedAt <= :now order by r.publishedAt desc, r.id asc")
    List<Recipe> findPublished(@Param("now") Instant now);

    @EntityGraph(attributePaths = {"author", "ingredients", "ingredients.ingredient"})
    @Query("select distinct r from Recipe r where r.author.username = :username order by r.publishedAt desc, r.id desc")
    List<Recipe> findAllByAuthorUsername(@Param("username") String username);

    Optional<Recipe> findByAuthor_UsernameAndName(String username, String name);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    Optional<Recipe> findForUpdateById(Long id);

    @EntityGraph(attributePaths = {
            "author",
            "ingredients",
            "ingredients.ingredient",
            "originalRecipe"
    })
    @Query("select distinct r from Recipe r where r.originalRecipe.id = :originalRecipeId order by r.publishedAt desc, r.id desc")
    List<Recipe> findModificationsByOriginalRecipeId(
            @Param("originalRecipeId") Long originalRecipeId
    );

    boolean existsByOriginalRecipe_Id(Long originalRecipeId);
}
