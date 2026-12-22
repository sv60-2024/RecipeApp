package com.recipeapp.backend.dto;

import com.recipeapp.backend.domain.PreparationType;

public class RecipeStepResponse {

    private Long id;
    private Integer stepOrder;
    private String title;
    private String description;
    private PreparationType preparationType;
    private Integer durationMinutes;

    public RecipeStepResponse() {
    }

    public RecipeStepResponse(
            Long id,
            Integer stepOrder,
            String title,
            String description,
            PreparationType preparationType,
            Integer durationMinutes
    ) {
        this.id = id;
        this.stepOrder = stepOrder;
        this.title = title;
        this.description = description;
        this.preparationType = preparationType;
        this.durationMinutes = durationMinutes;
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public Integer getStepOrder() {
        return stepOrder;
    }

    public void setStepOrder(Integer stepOrder) {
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