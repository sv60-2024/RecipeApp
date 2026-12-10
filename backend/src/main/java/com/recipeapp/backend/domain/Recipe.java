package com.recipeapp.backend.domain;

import jakarta.persistence.*;
import java.time.Instant;
import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "recipes", indexes = @Index(name = "idx_recipe_published", columnList = "published_at"))
public class Recipe {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String name;

    @Column(nullable = false, length = 2000)
    private String description;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    private User author;

    @Column(nullable = false)
    private int preparationMinutes;

    @Column(nullable = false)
    private int servings;

    @Column(nullable = false)
    private Instant publishedAt;

    @OneToMany(mappedBy = "recipe", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("id ASC")
    private List<RecipeIngredient> ingredients = new ArrayList<>();

    @Embedded
    private RecipeOrigin origin;

    protected Recipe() {
    }

    public Recipe(String name, String description, User author, int preparationMinutes,
                  int servings, Instant publishedAt) {
        this.name = name;
        this.description = description;
        this.author = author;
        this.preparationMinutes = preparationMinutes;
        this.servings = servings;
        this.publishedAt = publishedAt;
    }

    public void addIngredient(Ingredient ingredient, BigDecimal quantity, QuantityUnit unit) {
        ingredients.add(new RecipeIngredient(this, ingredient, quantity, unit));
    }

    public void clearIngredients() {
        ingredients.clear();
    }

    public Long getId() {
        return id;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    public User getAuthor() {
        return author;
    }

    public int getPreparationMinutes() {
        return preparationMinutes;
    }

    public void setPreparationMinutes(int preparationMinutes) {
        this.preparationMinutes = preparationMinutes;
    }

    public int getServings() {
        return servings;
    }

    public void setServings(int servings) {
        this.servings = servings;
    }

    public Instant getPublishedAt() {
        return publishedAt;
    }

    public List<RecipeIngredient> getIngredients() {
        return ingredients;
    }

    public RecipeOrigin getOrigin() {
        return origin;
    }

    public void setOrigin(RecipeOrigin origin) {
        this.origin = origin;
    }
}