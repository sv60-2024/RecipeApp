package com.recipeapp.backend.domain;

public enum PreparationType {

    COOKING(true),
    BAKING(true),
    FRYING(true),
    SAUTEING(true),
    GRILLING(true),
    BREADING(true),
    STEAMING(true),
    NO_HEAT(false),
    OTHER(false);

    private final boolean requiresDuration;

    PreparationType(boolean requiresDuration) {
        this.requiresDuration = requiresDuration;
    }

    public boolean requiresDuration() {
        return requiresDuration;
    }
}