package com.recipeapp.backend.dto;

import com.recipeapp.backend.domain.Notification;
import com.recipeapp.backend.domain.NotificationType;

import java.time.Instant;

public record NotificationResponse(
        Long id,
        NotificationType type,
        String message,
        String link,
        Instant createdAt,
        boolean read
) {

    public static NotificationResponse from(Notification notification) {
        return new NotificationResponse(
                notification.getId(),
                notification.getType(),
                notification.getMessage(),
                notification.getLink(),
                notification.getCreatedAt(),
                notification.isRead()
        );
    }
}
