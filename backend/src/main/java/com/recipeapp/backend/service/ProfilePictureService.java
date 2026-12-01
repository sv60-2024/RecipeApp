package com.recipeapp.backend.service;

import com.recipeapp.backend.domain.User;
import com.recipeapp.backend.repository.UserRepository;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import javax.imageio.ImageIO;
import java.awt.image.BufferedImage;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;

@Service
public class ProfilePictureService {

    private final UserRepository userRepository;

    private final Path uploadDirectory =
            Paths.get("uploads", "profile-pictures")
                    .toAbsolutePath()
                    .normalize();

    private static final long MAX_FILE_SIZE = 5 * 1024 * 1024;

    public ProfilePictureService(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    @Transactional
    public String uploadProfilePicture(
            String username,
            MultipartFile file
    ) {

        User user = userRepository.findByUsername(username)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "User not found"
                ));

        if (file.isEmpty()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "File cannot be empty"
            );
        }

        if (file.getSize() > MAX_FILE_SIZE) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Maximum file size is 5 MB"
            );
        }

        String contentType = file.getContentType();

        if (!"image/jpeg".equals(contentType)
                && !"image/png".equals(contentType)) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Only JPG and PNG images are allowed"
            );
        }

        try {

            BufferedImage image = ImageIO.read(file.getInputStream());

            if (image == null) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Invalid image file"
                );
            }

            Files.createDirectories(uploadDirectory);

            String filename = "user-" + user.getId() + ".png";

            Path filePath = uploadDirectory.resolve(filename);

            boolean saved = ImageIO.write(
                    image,
                    "png",
                    filePath.toFile()
            );

            if (!saved) {
                throw new IOException("Could not encode image");
            }

            String pictureUrl =
                    "http://localhost:8080/api/users/"
                            + user.getUsername()
                            + "/picture";

            user.setProfilePictureUrl(pictureUrl);

            userRepository.save(user);

            return pictureUrl;

        } catch (IOException e) {

            throw new ResponseStatusException(
                    HttpStatus.INTERNAL_SERVER_ERROR,
                    "Failed to save profile picture"
            );
        }
    }

    @Transactional(readOnly = true)
    public byte[] getProfilePicture(String username) {

        User user = userRepository.findByUsername(username)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "User not found"
                ));

        Path filePath = uploadDirectory.resolve(
                "user-" + user.getId() + ".png"
        );

        if (!Files.exists(filePath)) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Profile picture not found"
            );
        }

        try {
            return Files.readAllBytes(filePath);

        } catch (IOException e) {
            throw new ResponseStatusException(
                    HttpStatus.INTERNAL_SERVER_ERROR,
                    "Failed to load profile picture"
            );
        }
    }
}