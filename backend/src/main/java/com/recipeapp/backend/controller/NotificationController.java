package com.recipeapp.backend.controller;

import com.recipeapp.backend.dto.NotificationReadRequest;
import com.recipeapp.backend.dto.NotificationResponse;
import com.recipeapp.backend.service.NotificationService;

import jakarta.validation.Valid;

import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

// Obaveštenja prijavljenog korisnika (i običnog korisnika i administratora).
@RestController
@RequestMapping("/api/notifications")
public class NotificationController {

    private final NotificationService notificationService;

    public NotificationController(NotificationService notificationService) {
        this.notificationService = notificationService;
    }

    @GetMapping
    public ResponseEntity<List<NotificationResponse>> findMine(Authentication authentication) {
        return ResponseEntity.ok(notificationService.findMine(authentication.getName()));
    }

    @GetMapping("/unread-count")
    public ResponseEntity<Map<String, Long>> countUnread(Authentication authentication) {
        return ResponseEntity.ok(Map.of("count", notificationService.countUnread(authentication.getName())));
    }

    @PatchMapping("/{id}")
    public ResponseEntity<NotificationResponse> markRead(
            @PathVariable Long id,
            @Valid @RequestBody NotificationReadRequest request,
            Authentication authentication
    ) {
        return ResponseEntity.ok(
                notificationService.markRead(authentication.getName(), id, request.read())
        );
    }

    @PostMapping("/read-all")
    public ResponseEntity<Map<String, Integer>> markAllRead(Authentication authentication) {
        return ResponseEntity.ok(Map.of("updated", notificationService.markAllRead(authentication.getName())));
    }
}
