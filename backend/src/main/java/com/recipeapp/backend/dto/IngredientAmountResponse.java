package com.recipeapp.backend.dto;

import java.math.BigDecimal;

public class IngredientAmountResponse {

    private Long ingredientId;
    private String name;
    private BigDecimal quantity;
    private String unit;

    public IngredientAmountResponse() {
    }

    public IngredientAmountResponse(
            Long ingredientId,
            String name,
            BigDecimal quantity,
            String unit
    ) {
        this.ingredientId = ingredientId;
        this.name = name;
        this.quantity = quantity;
        this.unit = unit;
    }

    public Long getIngredientId() {
        return ingredientId;
    }

    public void setIngredientId(Long ingredientId) {
        this.ingredientId = ingredientId;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public BigDecimal getQuantity() {
        return quantity;
    }

    public void setQuantity(BigDecimal quantity) {
        this.quantity = quantity;
    }

    public String getUnit() {
        return unit;
    }

    public void setUnit(String unit) {
        this.unit = unit;
    }
}
