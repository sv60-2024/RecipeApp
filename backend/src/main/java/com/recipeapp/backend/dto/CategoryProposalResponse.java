package com.recipeapp.backend.dto;

import com.recipeapp.backend.domain.ProposalStatus;

import java.time.Instant;

// Predlog kako ga vide korisnik (svoje predloge) i administrator (sve predloge).
public record CategoryProposalResponse(
        Long id,
        Long ingredientId,
        String ingredientName,
        String currentCategory,
        String proposedName,
        String explanation,
        String proposer,
        ProposalStatus status,
        String resultCategory,
        String adminComment,
        Instant createdAt,
        Instant decidedAt
) {
}
