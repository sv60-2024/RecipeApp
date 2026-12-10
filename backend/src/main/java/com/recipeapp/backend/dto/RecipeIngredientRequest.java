package com.recipeapp.backend.dto;

import com.recipeapp.backend.domain.QuantityUnit;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;

import java.math.BigDecimal;

public class RecipeIngredientRequest {

    @NotNull
    private Long ingredientId;

    @NotNull
    @DecimalMin("0.000001")
    private BigDecimal quantity;

    @NotNull
    private QuantityUnit unit;

    public RecipeIngredientRequest() {
    }

    public Long getIngredientId() {
        return ingredientId;
    }

    public void setIngredientId(Long ingredientId) {
        this.ingredientId = ingredientId;
    }

    public BigDecimal getQuantity() {
        return quantity;
    }

    public void setQuantity(BigDecimal quantity) {
        this.quantity = quantity;
    }

    public QuantityUnit getUnit() {
        return unit;
    }

    public void setUnit(QuantityUnit unit) {
        this.unit = unit;
    }
}