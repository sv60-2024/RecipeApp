package com.recipeapp.backend.service;

import com.recipeapp.backend.domain.Notification;
import com.recipeapp.backend.domain.NotificationType;
import com.recipeapp.backend.domain.Role;
import com.recipeapp.backend.domain.User;
import com.recipeapp.backend.dto.NotificationResponse;
import com.recipeapp.backend.repository.NotificationRepository;
import com.recipeapp.backend.repository.UserRepository;

import org.springframework.http.HttpStatus;
import org.springframework.messaging.MessagingException;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.util.List;

// Pravi, čuva, šalje u realnom vremenu i vraća obaveštenja korisnika.
@Service
public class NotificationService {

    // Klijent prati /user/queue/notifications; Spring dodaje /user/{korisnik} sam.
    private static final String USER_DESTINATION = "/queue/notifications";

    // Najviše znakova u poruci (kolona "message" u tabeli notifications).
    private static final int MAX_MESSAGE_LENGTH = 500;

    private final NotificationRepository notificationRepository;
    private final UserRepository userRepository;
    private final SimpMessagingTemplate messagingTemplate;

    public NotificationService(
            NotificationRepository notificationRepository,
            UserRepository userRepository,
            SimpMessagingTemplate messagingTemplate
    ) {
        this.notificationRepository = notificationRepository;
        this.userRepository = userRepository;
        this.messagingTemplate = messagingTemplate;
    }

    // ---------- Slanje (koriste ga drugi servisi) ----------

    @Transactional
    public void notifyUser(User recipient, NotificationType type, String message, String link) {
        Notification notification = notificationRepository.save(
                new Notification(recipient, type, shorten(message), link, Instant.now())
        );

        sendAfterCommit(recipient.getUsername(), NotificationResponse.from(notification));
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

    // Dugačak tekst (npr. razlog odbijanja prijave) skraćuje se da stane u bazu.
    private String shorten(String message) {
        if (message.length() <= MAX_MESSAGE_LENGTH) {
            return message;
        }
        return message.substring(0, MAX_MESSAGE_LENGTH - 1) + "…";
    }

    // ---------- Isporuka u realnom vremenu ----------

    // Šalje tek kad se transakcija uspešno završi, da korisnik ne dobije obaveštenje koje nije sačuvano.
    private void sendAfterCommit(String username, NotificationResponse payload) {
        if (!TransactionSynchronizationManager.isSynchronizationActive()) {
            send(username, payload);
            return;
        }

        TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
            @Override
            public void afterCommit() {
                send(username, payload);
            }
        });
    }

    private void send(String username, NotificationResponse payload) {
        try {
            messagingTemplate.convertAndSendToUser(username, USER_DESTINATION, payload);
        } catch (MessagingException exception) {
            // Ako slanje ne uspe, obaveštenje je i dalje u bazi i vidi se u listi.
        }
    }
}
