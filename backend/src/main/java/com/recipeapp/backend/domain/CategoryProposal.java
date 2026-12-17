package com.recipeapp.backend.domain;

import jakarta.persistence.*;

import java.time.Instant;

// Predlog korisnika da se za neku namirnicu napravi nova kategorija.
@Entity
@Table(name = "category_proposals")
public class CategoryProposal {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    private User proposer;

    // Namirnica za koju je potrebna nova kategorija.
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    private Ingredient ingredient;

    @Column(nullable = false, length = 50)
    private String proposedName;

    @Column(length = 500)
    private String explanation;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private ProposalStatus status = ProposalStatus.PENDING;

    // Kategorija u koju je namirnica svrstana posle odluke (nova ili druga postojeća).
    @ManyToOne(fetch = FetchType.LAZY)
    private IngredientCategory resultCategory;

    @Column(length = 500)
    private String adminComment;

    @Column(nullable = false)
    private Instant createdAt;

    private Instant decidedAt;

    protected CategoryProposal() {
    }

    public CategoryProposal(
            User proposer,
            Ingredient ingredient,
            String proposedName,
            String explanation,
            Instant createdAt
    ) {
        this.proposer = proposer;
        this.ingredient = ingredient;
        this.proposedName = proposedName;
        this.explanation = explanation;
        this.createdAt = createdAt;
    }

    // Upisuje odluku administratora; posle toga predlog više ne čeka.
    public void decide(
            ProposalStatus status,
            IngredientCategory resultCategory,
            String adminComment,
            Instant decidedAt
    ) {
        this.status = status;
        this.resultCategory = resultCategory;
        this.adminComment = adminComment;
        this.decidedAt = decidedAt;
    }

    public boolean isPending() {
        return status == ProposalStatus.PENDING;
    }

    public Long getId() {
        return id;
    }

    public User getProposer() {
        return proposer;
    }

    public Ingredient getIngredient() {
        return ingredient;
    }

    public String getProposedName() {
        return proposedName;
    }

    public String getExplanation() {
        return explanation;
    }

    public ProposalStatus getStatus() {
        return status;
    }

    public IngredientCategory getResultCategory() {
        return resultCategory;
    }

    public String getAdminComment() {
        return adminComment;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public Instant getDecidedAt() {
        return decidedAt;
    }
}
