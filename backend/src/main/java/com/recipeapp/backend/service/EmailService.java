package com.recipeapp.backend.service;

import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;

@Service
public class EmailService {

    private final JavaMailSender mailSender;

    public EmailService(JavaMailSender mailSender) {
        this.mailSender = mailSender;
    }

    public void sendActivationEmail(String email, String token) {

        String activationLink =
                "http://localhost:8080/api/auth/activate?token=" + token;

        SimpleMailMessage message = new SimpleMailMessage();

        message.setTo(email);
        message.setSubject("RecipeApp - Account Activation");

        message.setText(
                "Welcome to RecipeApp!\n\n" +
                        "Click the following link to activate your account:\n\n" +
                        activationLink + "\n\n" +
                        "This link expires in 24 hours."
        );

        mailSender.send(message);
    }

    public void sendPasswordResetEmail(String email, String token) {

        String resetLink =
                "http://localhost:4200/reset-password?token=" + token;

        SimpleMailMessage message = new SimpleMailMessage();

        message.setTo(email);
        message.setSubject("RecipeApp - Password Reset");

        message.setText(
                "Hello!\n\n" +
                        "We received a request to reset your RecipeApp password.\n\n" +
                        "Use the following link to reset your password:\n\n" +
                        resetLink + "\n\n" +
                        "This link expires in 30 minutes.\n\n" +
                        "If you did not request a password reset, " +
                        "you can safely ignore this email."
        );

        mailSender.send(message);
    }
}