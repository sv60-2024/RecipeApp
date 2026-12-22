package com.recipeapp.backend.domain;

import jakarta.persistence.*;

@Entity
@Table(
        name = "recipe_steps",
        uniqueConstraints = {
                @UniqueConstraint(
                        name = "uk_recipe_step_position",
                        columnNames = {"recipe_id", "step_order"}
                )
        }
)
public class RecipeStep {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "recipe_id", nullable = false)
    private Recipe recipe;

    @Column(name = "step_order", nullable = false)
    private int stepOrder;

    @Column(nullable = false, length = 255)
    private String title;

    @Column(nullable = false, length = 2000)
    private String description;

    @Enumerated(EnumType.STRING)
    @Column(name = "preparation_type", nullable = false)
    private PreparationType preparationType;

    @Column(name = "duration_minutes")
    private Integer durationMinutes;

    protected RecipeStep() {
    }

    public RecipeStep(
            Recipe recipe,
            int stepOrder,
            String title,
            String description,
            PreparationType preparationType,
            Integer durationMinutes
    ) {
        this.recipe = recipe;
        this.stepOrder = stepOrder;
        this.title = title;
        this.description = description;
        this.preparationType = preparationType;
        this.durationMinutes = durationMinutes;
    }

    public Long getId() {
        return id;
    }

    public Recipe getRecipe() {
        return recipe;
    }

    public void setRecipe(Recipe recipe) {
        this.recipe = recipe;
    }

    public int getStepOrder() {
        return stepOrder;
    }

    public void setStepOrder(int stepOrder) {
        this.stepOrder = stepOrder;
    }

    public String getTitle() {
        return title;
    }

    public void setTitle(String title) {
        this.title = title;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    public PreparationType getPreparationType() {
        return preparationType;
    }

    public void setPreparationType(PreparationType preparationType) {
        this.preparationType = preparationType;
    }

    public Integer getDurationMinutes() {
        return durationMinutes;
    }

    public void setDurationMinutes(Integer durationMinutes) {
        this.durationMinutes = durationMinutes;
    }
}