package com.recipeapp.backend.controller;

import com.recipeapp.backend.service.ProfilePictureService;

import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.Map;

@RestController
@RequestMapping("/api/users")
public class ProfilePictureController {

    private final ProfilePictureService profilePictureService;

    public ProfilePictureController(ProfilePictureService profilePictureService) {
        this.profilePictureService = profilePictureService;
    }

    @PostMapping(
            value = "/me/picture",
            consumes = MediaType.MULTIPART_FORM_DATA_VALUE
    )
    public ResponseEntity<Map<String, String>> uploadProfilePicture(
            Authentication authentication,
            @RequestParam("file") MultipartFile file
    ) {

        String pictureUrl = profilePictureService.uploadProfilePicture(
                authentication.getName(),
                file
        );

        return ResponseEntity.ok(
                Map.of("profilePictureUrl", pictureUrl)
        );
    }

    @GetMapping("/{username}/picture")
    public ResponseEntity<byte[]> getProfilePicture(
            @PathVariable String username
    ) {

        byte[] picture = profilePictureService.getProfilePicture(username);

        return ResponseEntity.ok()
                .header(HttpHeaders.CACHE_CONTROL, "no-store")
                .contentType(MediaType.IMAGE_PNG)
                .body(picture);
    }
}