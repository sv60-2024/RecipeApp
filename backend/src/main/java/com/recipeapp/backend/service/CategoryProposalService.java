package com.recipeapp.backend.service;

import com.recipeapp.backend.domain.*;
import com.recipeapp.backend.dto.CategoryProposalRequest;
import com.recipeapp.backend.dto.CategoryProposalResponse;
import com.recipeapp.backend.dto.ProposalDecisionRequest;
import com.recipeapp.backend.repository.CategoryProposalRepository;
import com.recipeapp.backend.repository.IngredientCategoryRepository;
import com.recipeapp.backend.repository.IngredientRepository;
import com.recipeapp.backend.repository.UserRepository;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.util.List;

@Service
public class CategoryProposalService {

    private final CategoryProposalRepository proposalRepository;
    private final IngredientRepository ingredientRepository;
    private final IngredientCategoryRepository categoryRepository;
    private final UserRepository userRepository;

    public CategoryProposalService(
            CategoryProposalRepository proposalRepository,
            IngredientRepository ingredientRepository,
            IngredientCategoryRepository categoryRepository,
            UserRepository userRepository
    ) {
        this.proposalRepository = proposalRepository;
        this.ingredientRepository = ingredientRepository;
        this.categoryRepository = categoryRepository;
        this.userRepository = userRepository;
    }

    @Transactional
    public CategoryProposalResponse create(String username, CategoryProposalRequest request) {

        User proposer = userRepository.findByUsername(username)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found"));

        Ingredient ingredient = ingredientRepository.findById(request.getIngredientId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Ingredient not found"));

        String proposedName = request.getProposedName().trim();

        if (proposalRepository.existsByIngredientIdAndProposedNameIgnoreCaseAndStatus(
                ingredient.getId(), proposedName, ProposalStatus.PENDING)) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT, "The same proposal is already waiting for a decision"
            );
        }

        CategoryProposal proposal = proposalRepository.save(new CategoryProposal(
                proposer,
                ingredient,
                proposedName,
                clean(request.getExplanation()),
                Instant.now()
        ));

        return toResponse(proposal);
    }

    @Transactional(readOnly = true)
    public List<CategoryProposalResponse> findMine(String username) {
        return proposalRepository.findByProposerUsernameOrderByCreatedAtDesc(username)
                .stream()
                .map(this::toResponse)
                .toList();
    }

    // ---------- Administrator ----------

    @Transactional(readOnly = true)
    public List<CategoryProposalResponse> findAll() {
        return proposalRepository.findAllByOrderByCreatedAtDesc()
                .stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public long countPending() {
        return proposalRepository.countByStatus(ProposalStatus.PENDING);
    }

    // Prihvatanje: pravi se kategorija (ili koristi postojeća istog naziva) i namirnica se premešta u nju.
    @Transactional
    public CategoryProposalResponse accept(Long proposalId, ProposalDecisionRequest request) {

        CategoryProposal proposal = findPending(proposalId);

        String name = clean(request.getCategoryName());
        if (name == null) {
            name = proposal.getProposedName();
        }

        String categoryName = name;
        IngredientCategory category = categoryRepository.findByNameIgnoreCase(categoryName)
                .orElseGet(() -> {
                    IngredientCategory created = new IngredientCategory();
                    created.setName(categoryName);
                    return categoryRepository.save(created);
                });

        return decide(proposal, ProposalStatus.ACCEPTED, category, request.getComment());
    }

    // Druga kategorizacija: namirnica se premešta u postojeću kategoriju koju izabere administrator.
    @Transactional
    public CategoryProposalResponse reclassify(Long proposalId, ProposalDecisionRequest request) {

        CategoryProposal proposal = findPending(proposalId);

        if (request.getCategoryId() == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Category is required");
        }

        IngredientCategory category = categoryRepository.findById(request.getCategoryId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Category not found"));

        return decide(proposal, ProposalStatus.RECLASSIFIED, category, request.getComment());
    }

    @Transactional
    public CategoryProposalResponse reject(Long proposalId, ProposalDecisionRequest request) {

        CategoryProposal proposal = findPending(proposalId);

        return decide(proposal, ProposalStatus.REJECTED, null, request.getComment());
    }

    private CategoryProposal findPending(Long proposalId) {

        CategoryProposal proposal = proposalRepository.findById(proposalId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Proposal not found"));

        if (!proposal.isPending()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Proposal has already been decided");
        }

        return proposal;
    }

    private CategoryProposalResponse decide(
            CategoryProposal proposal,
            ProposalStatus status,
            IngredientCategory category,
            String comment
    ) {

        // Namirnica dobija novu kategoriju; jedinica i tip ostaju isti.
        if (category != null) {
            Ingredient ingredient = proposal.getIngredient();
            ingredient.defineCatalogDetails(category, ingredient.getDefaultUnit(), ingredient.getType());
        }

        proposal.decide(status, category, clean(comment), Instant.now());

        return toResponse(proposal);
    }

    private CategoryProposalResponse toResponse(CategoryProposal proposal) {

        Ingredient ingredient = proposal.getIngredient();

        return new CategoryProposalResponse(
                proposal.getId(),
                ingredient.getId(),
                ingredient.getName(),
                categoryName(ingredient.getCategory()),
                proposal.getProposedName(),
                proposal.getExplanation(),
                proposal.getProposer().getUsername(),
                proposal.getStatus(),
                categoryName(proposal.getResultCategory()),
                proposal.getAdminComment(),
                proposal.getCreatedAt(),
                proposal.getDecidedAt()
        );
    }

    private String categoryName(IngredientCategory category) {
        return category == null ? null : category.getName();
    }

    // Prazan tekst i razmaci znače "nije navedeno".
    private String clean(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }
}
