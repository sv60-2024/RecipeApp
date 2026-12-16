package com.recipeapp.backend.controller;

import com.recipeapp.backend.dto.ChangePasswordRequest;
import com.recipeapp.backend.dto.ForgotPasswordRequest;
import com.recipeapp.backend.dto.LoginRequest;
import com.recipeapp.backend.dto.LoginResponse;
import com.recipeapp.backend.dto.RegisterRequest;
import com.recipeapp.backend.dto.ResetPasswordRequest;
import com.recipeapp.backend.service.AuthService;

import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    @PostMapping("/register")
    public ResponseEntity<String> register(
            @Valid @RequestBody RegisterRequest request) {

        authService.register(request);

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body("Registration successful. Account activation required.");
    }

    @GetMapping("/activate")
    public ResponseEntity<String> activateAccount(
            @RequestParam String token) {

        authService.activateAccount(token);

        return ResponseEntity.ok("Account activated successfully.");
    }

    @PostMapping("/login")
    public ResponseEntity<LoginResponse> login(
            @Valid @RequestBody LoginRequest request) {

        LoginResponse response = authService.login(request);

        return ResponseEntity.ok(response);
    }

    @GetMapping("/check-availability")
    public ResponseEntity<Boolean> checkAvailability(
            @RequestParam String field,
            @RequestParam String value) {

        boolean available = authService.isAvailable(field, value);

        return ResponseEntity.ok(available);
    }

    @PostMapping("/change-password")
    public ResponseEntity<String> changePassword(
            Authentication authentication,
            @Valid @RequestBody ChangePasswordRequest request) {

        authService.changePassword(authentication.getName(), request);

        return ResponseEntity.ok("Password changed successfully.");
    }

    @PostMapping("/forgot-password")
    public ResponseEntity<String> forgotPassword(
            @Valid @RequestBody ForgotPasswordRequest request) {

        authService.forgotPassword(request);

        return ResponseEntity.ok(
                "If an active account exists with this email, " +
                        "a password reset link has been sent."
        );
    }

    @PostMapping("/reset-password")
    public ResponseEntity<String> resetPassword(
            @Valid @RequestBody ResetPasswordRequest request) {

        authService.resetPassword(request);

        return ResponseEntity.ok("Password reset successfully.");
    }
}