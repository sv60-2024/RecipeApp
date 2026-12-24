package com.recipeapp.backend.dto;

import com.recipeapp.backend.domain.ContentReport;
import com.recipeapp.backend.domain.ContentReport.Status;
import com.recipeapp.backend.domain.ContentReport.TargetType;
import java.time.Instant;

public record ContentReportResponse(
        Long id, TargetType targetType, Long targetId, String targetTitle,
        String reporter, String reason, Instant createdAt, Status status, String rejectionReason
) {
    public static ContentReportResponse from(ContentReport report) {
        return new ContentReportResponse(report.getId(), report.getTargetType(), report.getTargetId(),
                report.getTargetTitle(), report.getReporter().getUsername(), report.getReason(),
                report.getCreatedAt(), report.getStatus(), report.getRejectionReason());
    }
}
