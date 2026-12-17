package com.recipeapp.backend.service;

import com.recipeapp.backend.domain.Notification;
import com.recipeapp.backend.domain.NotificationType;
import com.recipeapp.backend.domain.Role;
import com.recipeapp.backend.domain.User;
import com.recipeapp.backend.repository.NotificationRepository;
import com.recipeapp.backend.repository.UserRepository;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;

// Pravi i čuva obaveštenja. Isporuka u realnom vremenu i pregled obaveštenja su deo ISS-23.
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
}
