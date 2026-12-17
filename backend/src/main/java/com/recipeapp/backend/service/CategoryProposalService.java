package com.recipeapp.backend.service;

import com.recipeapp.backend.domain.*;
import com.recipeapp.backend.dto.CategoryProposalRequest;
import com.recipeapp.backend.dto.CategoryProposalResponse;
import com.recipeapp.backend.repository.CategoryProposalRepository;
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
    private final UserRepository userRepository;

    public CategoryProposalService(
            CategoryProposalRepository proposalRepository,
            IngredientRepository ingredientRepository,
            UserRepository userRepository
    ) {
        this.proposalRepository = proposalRepository;
        this.ingredientRepository = ingredientRepository;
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
