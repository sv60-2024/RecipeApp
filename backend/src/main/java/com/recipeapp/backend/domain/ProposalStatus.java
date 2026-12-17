package com.recipeapp.backend.domain;

// Stanje predloga nove kategorije namirnica.
public enum ProposalStatus {
    // Čeka odluku administratora.
    PENDING,
    // Prihvaćen: napravljena je predložena kategorija i namirnica je u nju premeštena.
    ACCEPTED,
    // Odbijen.
    REJECTED,
    // Administrator je namirnicu svrstao u drugu, postojeću kategoriju.
    RECLASSIFIED
}
