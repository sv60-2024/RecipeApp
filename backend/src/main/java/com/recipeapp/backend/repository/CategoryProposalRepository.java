package com.recipeapp.backend.repository;

import com.recipeapp.backend.domain.CategoryProposal;
import com.recipeapp.backend.domain.ProposalStatus;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface CategoryProposalRepository extends JpaRepository<CategoryProposal, Long> {

    // Predlozi jednog korisnika, najnoviji prvi.
    @EntityGraph(attributePaths = {"proposer", "ingredient", "resultCategory"})
    List<CategoryProposal> findByProposerUsernameOrderByCreatedAtDesc(String username);

    // Svi predlozi za administratora, najnoviji prvi.
    @EntityGraph(attributePaths = {"proposer", "ingredient", "resultCategory"})
    List<CategoryProposal> findAllByOrderByCreatedAtDesc();

    // Da isti predlog za istu namirnicu ne čeka dvaput.
    boolean existsByIngredientIdAndProposedNameIgnoreCaseAndStatus(
            Long ingredientId,
            String proposedName,
            ProposalStatus status
    );

    long countByStatus(ProposalStatus status);
}
