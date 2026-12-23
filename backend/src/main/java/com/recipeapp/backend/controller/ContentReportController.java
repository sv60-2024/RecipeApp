package com.recipeapp.backend.controller;

import com.recipeapp.backend.dto.ContentReportDecisionRequest;
import com.recipeapp.backend.dto.ContentReportResponse;
import com.recipeapp.backend.dto.CreateContentReportRequest;
import com.recipeapp.backend.service.ContentReportService;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api")
public class ContentReportController {

    private final ContentReportService reports;

    public ContentReportController(ContentReportService reports) {
        this.reports = reports;
    }

    @PostMapping("/reports")
    @ResponseStatus(HttpStatus.CREATED)
    public ContentReportResponse create(Authentication authentication,
                                        @Valid @RequestBody CreateContentReportRequest request) {
        return reports.create(authentication.getName(), request);
    }

    @GetMapping("/reports")
    public List<ContentReportResponse> listOwn(Authentication authentication) {
        return reports.listOwn(authentication.getName());
    }

    @PatchMapping("/reports/{id}/withdraw")
    public ContentReportResponse withdraw(Authentication authentication, @PathVariable Long id) {
        return reports.withdraw(authentication.getName(), id);
    }

    @GetMapping("/admin/reports")
    public List<ContentReportResponse> listAll() {
        return reports.listAll();
    }

    @PatchMapping("/admin/reports/{id}/decision")
    public ContentReportResponse decide(@PathVariable Long id, @Valid @RequestBody ContentReportDecisionRequest request) {
        return reports.decide(id, request);
    }
}
