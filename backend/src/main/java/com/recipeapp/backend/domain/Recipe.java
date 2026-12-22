package com.recipeapp.backend.domain;

import jakarta.persistence.*;
import java.time.Instant;
import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(
        name = "recipes",
        indexes = @Index(
                name = "idx_recipe_published",
                columnList = "published_at"
        )
)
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

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "meal_type_id")
    private MealType mealType;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "dish_type_id")
    private DishType dishType;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "diet_type_id")
    private DietType dietType;

    @Column(name = "story", length = 2000)
    private String story;

    @OneToMany(
            mappedBy = "recipe",
            cascade = CascadeType.ALL,
            orphanRemoval = true
    )
    @OrderBy("id ASC")
    private List<RecipeIngredient> ingredients = new ArrayList<>();

    @OneToMany(
            mappedBy = "recipe",
            cascade = CascadeType.ALL,
            orphanRemoval = true
    )
    @OrderBy("stepOrder ASC")
    private List<RecipeStep> steps = new ArrayList<>();

    @Embedded
    private RecipeOrigin origin;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "original_recipe_id")
    private Recipe originalRecipe;

    @Column(name = "modification_explanation", length = 2000)
    private String modificationExplanation;

    protected Recipe() {
    }

    public Recipe(
            String name,
            String description,
            User author,
            int preparationMinutes,
            int servings,
            Instant publishedAt
    ) {
        this.name = name;
        this.description = description;
        this.author = author;
        this.preparationMinutes = preparationMinutes;
        this.servings = servings;
        this.publishedAt = publishedAt;
    }

    public void addIngredient(
            Ingredient ingredient,
            BigDecimal quantity,
            QuantityUnit unit
    ) {
        ingredients.add(
                new RecipeIngredient(
                        this,
                        ingredient,
                        quantity,
                        unit
                )
        );
    }

    public void clearIngredients() {
        ingredients.clear();
    }

    public void addStep(
            int stepOrder,
            String title,
            String description,
            PreparationType preparationType,
            Integer durationMinutes
    ) {
        steps.add(
                new RecipeStep(
                        this,
                        stepOrder,
                        title,
                        description,
                        preparationType,
                        durationMinutes
                )
        );
    }

    public void clearSteps() {
        steps.clear();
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

    public MealType getMealType() {
        return mealType;
    }

    public void setMealType(MealType mealType) {
        this.mealType = mealType;
    }

    public DishType getDishType() {
        return dishType;
    }

    public void setDishType(DishType dishType) {
        this.dishType = dishType;
    }

    public DietType getDietType() {
        return dietType;
    }

    public void setDietType(DietType dietType) {
        this.dietType = dietType;
    }

    public String getStory() {
        return story;
    }

    public void setStory(String story) {
        this.story = story;
    }

    public List<RecipeIngredient> getIngredients() {
        return ingredients;
    }

    public List<RecipeStep> getSteps() {
        return steps;
    }

    public RecipeOrigin getOrigin() {
        return origin;
    }

    public void setOrigin(RecipeOrigin origin) {
        this.origin = origin;
    }

    public Recipe getOriginalRecipe() {
        return originalRecipe;
    }

    public void setOriginalRecipe(Recipe originalRecipe) {
        this.originalRecipe = originalRecipe;
    }

    public String getModificationExplanation() {
        return modificationExplanation;
    }

    public void setModificationExplanation(
            String modificationExplanation
    ) {
        this.modificationExplanation = modificationExplanation;
    }
}