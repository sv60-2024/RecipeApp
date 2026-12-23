package com.recipeapp.backend.service;

import com.recipeapp.backend.domain.Notification;
import com.recipeapp.backend.domain.NotificationType;
import com.recipeapp.backend.domain.Role;
import com.recipeapp.backend.domain.User;
import com.recipeapp.backend.dto.NotificationResponse;
import com.recipeapp.backend.repository.NotificationRepository;
import com.recipeapp.backend.repository.UserRepository;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.util.List;

// Pravi, čuva i vraća obaveštenja korisnika.
@Service
public class NotificationService {

    private final NotificationRepository notificationRepository;
    private final UserRepository userRepository;

    public NotificationService(
            NotificationRepository notificationRepository,
            UserRepository userRepository
    ) {
        this.notificationRepository = notificationRepository;
        this.userRepository = userRepository;
    }

    // ---------- Slanje (koriste ga drugi servisi) ----------

    @Transactional
    public void notifyUser(User recipient, NotificationType type, String message, String link) {
        notificationRepository.save(new Notification(recipient, type, message, link, Instant.now()));
    }

    @Transactional
    public void notifyAdmins(NotificationType type, String message, String link) {
        for (User admin : userRepository.findByRole(Role.ADMIN)) {
            notifyUser(admin, type, message, link);
        }
    }

    // ---------- Pregled (koristi ga NotificationController) ----------

    @Transactional(readOnly = true)
    public List<NotificationResponse> findMine(String username) {
        return notificationRepository.findByRecipientUsernameOrderByCreatedAtDescIdDesc(username)
                .stream()
                .map(NotificationResponse::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public long countUnread(String username) {
        return notificationRepository.countByRecipientUsernameAndReadFalse(username);
    }

    @Transactional
    public NotificationResponse markRead(String username, Long id, boolean read) {
        Notification notification = notificationRepository.findByIdAndRecipientUsername(id, username)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Notification not found"
                ));

        notification.markRead(read);

        return NotificationResponse.from(notification);
    }

    @Transactional
    public int markAllRead(String username) {
        return notificationRepository.markAllRead(username);
    }
}
