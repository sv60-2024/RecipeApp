package com.recipeapp.backend.service;

import com.recipeapp.backend.dto.LoginRequest;
import com.recipeapp.backend.dto.LoginResponse;
import com.recipeapp.backend.security.JwtService;
import com.recipeapp.backend.domain.ActivationToken;
import com.recipeapp.backend.domain.User;
import com.recipeapp.backend.dto.RegisterRequest;
import com.recipeapp.backend.repository.ActivationTokenRepository;
import com.recipeapp.backend.repository.UserRepository;

import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;
import java.util.UUID;

@Service
public class AuthService {

    private final JwtService jwtService;
    private final UserRepository userRepository;
    private final ActivationTokenRepository activationTokenRepository;
    private final PasswordEncoder passwordEncoder;
    private final EmailService emailService;

    public AuthService(UserRepository userRepository,
                       ActivationTokenRepository activationTokenRepository,
                       PasswordEncoder passwordEncoder,
                       EmailService emailService,
                       JwtService jwtService) {

        this.userRepository = userRepository;
        this.activationTokenRepository = activationTokenRepository;
        this.passwordEncoder = passwordEncoder;
        this.emailService = emailService;
        this.jwtService = jwtService;
    }

    @Transactional
    public void register(RegisterRequest request) {

        if (!request.getPassword().equals(request.getConfirmPassword())) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Passwords do not match"
            );
        }

        if (userRepository.existsByUsername(request.getUsername())) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Username already exists"
            );
        }

        if (userRepository.existsByEmail(request.getEmail())) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Email already exists"
            );
        }

        User user = new User(
                request.getUsername(),
                request.getEmail(),
                passwordEncoder.encode(request.getPassword())
        );

        userRepository.save(user);

        String token = UUID.randomUUID().toString();

        ActivationToken activationToken = new ActivationToken(
                token,
                user,
                LocalDateTime.now().plusHours(24)
        );

        activationTokenRepository.save(activationToken);
        emailService.sendActivationEmail(user.getEmail(), token);
    }

    @Transactional
    public void activateAccount(String token) {

        ActivationToken activationToken = activationTokenRepository
                .findByToken(token)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Invalid activation token"
                ));

        if (activationToken.getExpiresAt().isBefore(LocalDateTime.now())) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Activation token has expired"
            );
        }

        User user = activationToken.getUser();

        user.setEnabled(true);

        userRepository.save(user);

        activationTokenRepository.delete(activationToken);
    }

    public LoginResponse login(LoginRequest request) {

        String usernameOrEmail = request.getUsernameOrEmail();

        User user = userRepository.findByUsername(usernameOrEmail)
                .or(() -> userRepository.findByEmail(usernameOrEmail))
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.UNAUTHORIZED,
                        "Invalid username/email or password"
                ));

        if (!passwordEncoder.matches(request.getPassword(), user.getPassword())) {
            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Invalid username/email or password"
            );
        }

        if (!user.isEnabled()) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Account is not activated"
            );
        }

        String token = jwtService.generateToken(user);

        return new LoginResponse(
                token,
                user.getUsername(),
                user.getRole().name()
        );
    }

    public boolean isAvailable(String field, String value) {

        if (value == null || value.isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Value is required"
            );
        }

        return switch (field) {
            case "username" -> !userRepository.existsByUsername(value);
            case "email" -> !userRepository.existsByEmail(value);
            default -> throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Invalid field"
            );
        };
    }
}