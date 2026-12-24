package com.recipeapp.backend.domain;

// Vrsta obaveštenja, da bi prikaz mogao da ih razlikuje.
public enum NotificationType {
    // Administratoru: stigao je nov predlog kategorije.
    CATEGORY_PROPOSAL_CREATED,
    // Autoru predloga: administrator je odlučio o predlogu.
    CATEGORY_PROPOSAL_DECIDED,
    // Administratoru: stigla je nova prijava sadržaja.
    CONTENT_REPORT_CREATED,
    // Autoru prijave: administrator je odlučio o prijavi.
    CONTENT_REPORT_DECIDED
}
