package com.recipeapp.backend.repository;

import com.recipeapp.backend.domain.Notification;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface NotificationRepository extends JpaRepository<Notification, Long> {

    // Najnovija prva.
    List<Notification> findByRecipientUsernameOrderByCreatedAtDescIdDesc(String username);

    // Korisnik sme da menja samo svoja obaveštenja.
    Optional<Notification> findByIdAndRecipientUsername(Long id, String username);

    long countByRecipientUsernameAndReadFalse(String username);

    @Modifying
    @Query("update Notification n set n.read = true "
            + "where n.read = false and n.recipient.id = "
            + "(select u.id from User u where u.username = :username)")
    int markAllRead(@Param("username") String username);
}
