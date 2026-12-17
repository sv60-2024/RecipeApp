package com.recipeapp.backend.controller;

import com.recipeapp.backend.dto.CategoryProposalResponse;
import com.recipeapp.backend.dto.ProposalDecisionRequest;
import com.recipeapp.backend.service.CategoryProposalService;

import jakarta.validation.Valid;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

// Sve putanje su pod /api/admin, pa ih SecurityConfig dozvoljava samo administratoru.
@RestController
@RequestMapping("/api/admin/category-proposals")
public class AdminCategoryProposalController {

    private final CategoryProposalService proposalService;

    public AdminCategoryProposalController(CategoryProposalService proposalService) {
        this.proposalService = proposalService;
    }

    @GetMapping
    public ResponseEntity<List<CategoryProposalResponse>> findAll() {
        return ResponseEntity.ok(proposalService.findAll());
    }

    @GetMapping("/pending-count")
    public ResponseEntity<Map<String, Long>> countPending() {
        return ResponseEntity.ok(Map.of("count", proposalService.countPending()));
    }

    @PostMapping("/{id}/accept")
    public ResponseEntity<CategoryProposalResponse> accept(
            @PathVariable Long id,
            @Valid @RequestBody ProposalDecisionRequest request
    ) {
        return ResponseEntity.ok(proposalService.accept(id, request));
    }

    @PostMapping("/{id}/reclassify")
    public ResponseEntity<CategoryProposalResponse> reclassify(
            @PathVariable Long id,
            @Valid @RequestBody ProposalDecisionRequest request
    ) {
        return ResponseEntity.ok(proposalService.reclassify(id, request));
    }

    @PostMapping("/{id}/reject")
    public ResponseEntity<CategoryProposalResponse> reject(
            @PathVariable Long id,
            @Valid @RequestBody ProposalDecisionRequest request
    ) {
        return ResponseEntity.ok(proposalService.reject(id, request));
    }
}
