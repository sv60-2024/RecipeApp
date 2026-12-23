package com.recipeapp.backend.service;

import com.recipeapp.backend.domain.ContentReport;
import com.recipeapp.backend.domain.ContentReport.Status;
import com.recipeapp.backend.dto.ContentReportDecisionRequest;
import com.recipeapp.backend.dto.ContentReportResponse;
import com.recipeapp.backend.dto.CreateContentReportRequest;
import com.recipeapp.backend.repository.ContentReportRepository;
import com.recipeapp.backend.repository.RecipePhotoRepository;
import com.recipeapp.backend.repository.RecipeRepository;
import com.recipeapp.backend.repository.UserRepository;
import java.time.Clock;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
@Transactional(readOnly = true)
public class ContentReportService {

    private final ContentReportRepository reports;
    private final UserRepository users;
    private final RecipeRepository recipes;
    private final RecipePhotoRepository photos;
    private final RecipeService recipeService;
    private final RecipePhotoService recipePhotoService;
    private final Clock clock;

    public ContentReportService(ContentReportRepository reports, UserRepository users,
                                RecipeRepository recipes, RecipePhotoRepository photos,
                                RecipeService recipeService, RecipePhotoService recipePhotoService,
                                Clock clock) {
        this.reports = reports;
        this.users = users;
        this.recipes = recipes;
        this.photos = photos;
        this.recipeService = recipeService;
        this.recipePhotoService = recipePhotoService;
        this.clock = clock;
    }

    @Transactional
    public ContentReportResponse create(String username, CreateContentReportRequest request) {
        var reporter = users.findByUsername(username)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "User not found"));
        if (!reporter.isEnabled()) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Account is not activated");
        }
        String title = switch (request.targetType()) {
            case RECIPE -> recipes.findById(request.targetId())
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Recipe not found"))
                    .getName();
            case PHOTO -> photos.findById(request.targetId())
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Photo not found"))
                    .getRecipe().getName();
            case COMMENT -> throw commentsUnavailable();
        };
        var report = new ContentReport(request.targetType(), request.targetId(), title,
                reporter, request.reason().strip(), clock.instant());
        return ContentReportResponse.from(reports.save(report));
    }

    public List<ContentReportResponse> listOwn(String username) {
        return reports.findByReporter_UsernameOrderByCreatedAtDescIdDesc(username)
                .stream().map(ContentReportResponse::from).toList();
    }

    @Transactional
    public ContentReportResponse withdraw(String username, Long id) {
        ContentReport report = reports.findByIdAndReporter_Username(id, username)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Report not found"));
        requireNew(report);
        report.withdraw();
        return ContentReportResponse.from(report);
    }

    public List<ContentReportResponse> listAll() {
        return reports.findAllByOrderByCreatedAtDescIdDesc()
                .stream().map(ContentReportResponse::from).toList();
    }

    @Transactional
    public ContentReportResponse decide(Long id, ContentReportDecisionRequest request) {
        ContentReport report = reports.findByIdIs(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Report not found"));
        requireNew(report);
        boolean removeContent = Boolean.TRUE.equals(request.removeContent());

        switch (request.decision()) {
            case ACCEPT -> {
                if (removeContent) {
                    switch (report.getTargetType()) {
                        case RECIPE -> recipeService.removeReportedRecipe(report.getTargetId());
                        case PHOTO -> recipePhotoService.removeReportedPhoto(report.getTargetId());
                        case COMMENT -> throw commentsUnavailable();
                    }
                }
                report.accept();
            }
            case REJECT -> {
                if (removeContent) {
                    throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Rejected content cannot be removed");
                }
                if (request.reason() == null || request.reason().isBlank()) {
                    throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "A rejection reason is required");
                }
                report.reject(request.reason().strip());
            }
        }
        return ContentReportResponse.from(report);
    }

    private void requireNew(ContentReport report) {
        if (report.getStatus() != Status.NEW) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "The report has already been processed");
        }
    }

    private ResponseStatusException commentsUnavailable() {
        return new ResponseStatusException(HttpStatus.NOT_IMPLEMENTED,
                "Comment reporting is not available yet");
    }
}
