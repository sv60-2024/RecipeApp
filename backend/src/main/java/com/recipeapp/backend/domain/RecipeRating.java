package com.recipeapp.backend.domain;

import jakarta.persistence.*;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import java.time.Instant;

@Entity
@Table(name = "recipe_ratings", uniqueConstraints =
    @UniqueConstraint(columnNames = {"recipe_id", "user_id"}))
public class RecipeRating {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    private Recipe recipe;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id")
    private User user;

    @Min(1)
    @Max(5)
    @Column(name = "rating_value", nullable = false)
    private int value;

    @Column(nullable = false)
    private Instant ratedAt;

    protected RecipeRating() {
    }

    public RecipeRating(Recipe recipe, User user, int value, Instant ratedAt) {
        this.recipe = recipe;
        this.user = user;
        this.value = value;
        this.ratedAt = ratedAt;
    }
}
