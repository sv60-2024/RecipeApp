package com.recipeapp.backend.controller;

import com.recipeapp.backend.dto.CategoryProposalRequest;
import com.recipeapp.backend.dto.CategoryProposalResponse;
import com.recipeapp.backend.service.CategoryProposalService;

import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/category-proposals")
public class CategoryProposalController {

    private final CategoryProposalService proposalService;

    public CategoryProposalController(CategoryProposalService proposalService) {
        this.proposalService = proposalService;
    }

    @PostMapping
    public ResponseEntity<CategoryProposalResponse> create(
            @Valid @RequestBody CategoryProposalRequest request,
            Authentication authentication
    ) {
        CategoryProposalResponse response = proposalService.create(authentication.getName(), request);

        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @GetMapping("/mine")
    public ResponseEntity<List<CategoryProposalResponse>> findMine(Authentication authentication) {
        return ResponseEntity.ok(proposalService.findMine(authentication.getName()));
    }
}
