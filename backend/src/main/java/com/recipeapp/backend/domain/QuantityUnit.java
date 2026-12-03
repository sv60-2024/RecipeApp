package com.recipeapp.backend.domain;

import java.math.BigDecimal;

public enum QuantityUnit {
    G("g", "mass", BigDecimal.ONE), KG("kg", "mass", new BigDecimal("1000")),
    ML("ml", "volume", BigDecimal.ONE), L("l", "volume", new BigDecimal("1000")),
    PIECE("piece", "piece", BigDecimal.ONE);

    private final String symbol;
    private final String dimension;
    private final BigDecimal multiplier;

    QuantityUnit(String symbol, String dimension, BigDecimal multiplier) {
        this.symbol = symbol;
        this.dimension = dimension;
        this.multiplier = multiplier;
    }

    public String getSymbol() {
        return symbol;
    }

    public String getDimension() {
        return dimension;
    }

    public BigDecimal toBase(BigDecimal amount) {
        return amount.multiply(multiplier);
    }
}
