package com.recipeapp.backend.dto;

import jakarta.validation.constraints.NotNull;

// true = pročitano, false = vrati na nepročitano.
public record NotificationReadRequest(@NotNull Boolean read) {
}
