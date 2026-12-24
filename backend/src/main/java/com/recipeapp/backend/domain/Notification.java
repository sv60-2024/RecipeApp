package com.recipeapp.backend.domain;

import jakarta.persistence.*;

import java.time.Instant;

// Obaveštenje sačuvano u bazi, da bi mu korisnik mogao pristupiti i kasnije.
@Entity
@Table(name = "notifications")
public class Notification {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    private User recipient;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 40)
    private NotificationType type;

    @Column(nullable = false, length = 500)
    private String message;

    // Stranica aplikacije na koju vodi klik na obaveštenje, npr. "/admin/proposals".
    @Column(length = 200)
    private String link;

    @Column(nullable = false)
    private Instant createdAt;

    @Column(name = "is_read", nullable = false)
    private boolean read = false;

    protected Notification() {
    }

    public Notification(User recipient, NotificationType type, String message, String link, Instant createdAt) {
        this.recipient = recipient;
        this.type = type;
        this.message = message;
        this.link = link;
        this.createdAt = createdAt;
    }

    public Long getId() {
        return id;
    }

    public User getRecipient() {
        return recipient;
    }

    public NotificationType getType() {
        return type;
    }

    public String getMessage() {
        return message;
    }

    public String getLink() {
        return link;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public boolean isRead() {
        return read;
    }

    // Korisnik može obaveštenje označiti kao pročitano, ali i vratiti na nepročitano.
    public void markRead(boolean read) {
        this.read = read;
    }
}
