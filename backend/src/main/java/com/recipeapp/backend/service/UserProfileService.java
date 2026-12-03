package com.recipeapp.backend.service;

import com.recipeapp.backend.domain.User;
import com.recipeapp.backend.dto.UpdateProfileRequest;
import com.recipeapp.backend.dto.UserProfileResponse;
import com.recipeapp.backend.repository.UserRepository;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class UserProfileService {

    private final UserRepository userRepository;

    public UserProfileService(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    @Transactional(readOnly = true)
    public UserProfileResponse getMyProfile(String username) {

        User user = userRepository.findByUsername(username)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "User not found"
                ));

        return toResponse(user);
    }

    @Transactional(readOnly = true)
    public UserProfileResponse getUserProfile(String username) {

        User user = userRepository.findByUsername(username)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "User not found"
                ));

        return toResponse(user);
    }

    @Transactional
    public UserProfileResponse updateMyProfile(
            String username,
            UpdateProfileRequest request
    ) {

        User user = userRepository.findByUsername(username)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "User not found"
                ));

        if (request.getRegion() != null) {
            user.setRegion(request.getRegion().trim());
        }

        if (request.getBio() != null) {
            user.setBio(request.getBio().trim());
        }

        userRepository.save(user);

        return toResponse(user);
    }

    private UserProfileResponse toResponse(User user) {

        return new UserProfileResponse(
                user.getUsername(),
                user.getRegion(),
                user.getBio(),
                user.getProfilePictureUrl(),
                0
        );
    }
}