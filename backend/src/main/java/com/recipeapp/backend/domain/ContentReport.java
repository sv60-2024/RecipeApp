package com.recipeapp.backend.domain;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "content_reports")
public class ContentReport {

    public enum TargetType { RECIPE, COMMENT, PHOTO }
    public enum Status { NEW, ACCEPTED, REJECTED, WITHDRAWN }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private TargetType targetType;

    @Column(nullable = false)
    private Long targetId;

    @Column(nullable = false)
    private String targetTitle;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    private User reporter;

    @Column(nullable = false, length = 2000)
    private String reason;

    @Column(nullable = false)
    private Instant createdAt;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private Status status = Status.NEW;

    @Column(length = 2000)
    private String rejectionReason;

    protected ContentReport() {
    }

    public ContentReport(TargetType targetType, Long targetId, String targetTitle, User reporter,
                         String reason, Instant createdAt) {
        this.targetType = targetType;
        this.targetId = targetId;
        this.targetTitle = targetTitle;
        this.reporter = reporter;
        this.reason = reason;
        this.createdAt = createdAt;
    }

    public Long getId() { return id; }
    public TargetType getTargetType() { return targetType; }
    public Long getTargetId() { return targetId; }
    public String getTargetTitle() { return targetTitle; }
    public User getReporter() { return reporter; }
    public String getReason() { return reason; }
    public Instant getCreatedAt() { return createdAt; }
    public Status getStatus() { return status; }
    public String getRejectionReason() { return rejectionReason; }

    public void withdraw() {
        status = Status.WITHDRAWN;
    }

    public void accept() {
        status = Status.ACCEPTED;
    }

    public void reject(String reason) {
        status = Status.REJECTED;
        rejectionReason = reason;
    }
}
