package com.recipeapp.backend.repository;

import com.recipeapp.backend.domain.PasswordResetToken;
import com.recipeapp.backend.domain.User;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface PasswordResetTokenRepository
        extends JpaRepository<PasswordResetToken, Long> {

    Optional<PasswordResetToken> findByToken(String token);

    void deleteByUser(User user);
}