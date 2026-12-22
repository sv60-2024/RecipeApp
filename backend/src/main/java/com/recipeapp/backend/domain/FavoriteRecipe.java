package com.recipeapp.backend.domain;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(
        name = "favorite_recipes",
        uniqueConstraints = @UniqueConstraint(
                columnNames = {"user_id", "recipe_id"}
        )
)
public class FavoriteRecipe {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "recipe_id", nullable = false)
    private Recipe recipe;

    @Column(nullable = false)
    private Instant createdAt;

    protected FavoriteRecipe() {
    }

    public FavoriteRecipe(User user, Recipe recipe) {
        this.user = user;
        this.recipe = recipe;
        this.createdAt = Instant.now();
    }

    public Long getId() {
        return id;
    }

    public User getUser() {
        return user;
    }

    public Recipe getRecipe() {
        return recipe;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }
}