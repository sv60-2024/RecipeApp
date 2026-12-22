package com.recipeapp.backend.controller;

import com.recipeapp.backend.dto.RecipePhotoResponse;
import com.recipeapp.backend.service.RecipePhotoService;

import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

@RestController
@RequestMapping("/api/recipes")
public class RecipePhotoController {

    private final RecipePhotoService recipePhotoService;

    public RecipePhotoController(RecipePhotoService recipePhotoService) {
        this.recipePhotoService = recipePhotoService;
    }

    @PostMapping(
            value = "/{recipeId}/photos",
            consumes = MediaType.MULTIPART_FORM_DATA_VALUE
    )
    public ResponseEntity<RecipePhotoResponse> uploadRecipePhoto(
            @PathVariable Long recipeId,
            @RequestParam("file") MultipartFile file,
            @RequestParam(value = "mainPhoto", defaultValue = "false")
            boolean mainPhoto,
            Authentication authentication
    ) {
        RecipePhotoResponse response =
                recipePhotoService.uploadRecipePhoto(
                        recipeId,
                        file,
                        mainPhoto,
                        authentication.getName()
                );

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(response);
    }

    @PostMapping(
            value = "/{recipeId}/steps/{stepId}/photos",
            consumes = MediaType.MULTIPART_FORM_DATA_VALUE
    )
    public ResponseEntity<RecipePhotoResponse> uploadStepPhoto(
            @PathVariable Long recipeId,
            @PathVariable Long stepId,
            @RequestParam("file") MultipartFile file,
            Authentication authentication
    ) {
        RecipePhotoResponse response =
                recipePhotoService.uploadStepPhoto(
                        recipeId,
                        stepId,
                        file,
                        authentication.getName()
                );

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(response);
    }

    @GetMapping("/{recipeId}/photos")
    public ResponseEntity<List<RecipePhotoResponse>> getRecipePhotos(
            @PathVariable Long recipeId
    ) {
        List<RecipePhotoResponse> photos =
                recipePhotoService.getRecipePhotos(recipeId);

        return ResponseEntity.ok(photos);
    }

    @GetMapping("/{recipeId}/steps/{stepId}/photos")
    public ResponseEntity<List<RecipePhotoResponse>> getStepPhotos(
            @PathVariable Long recipeId,
            @PathVariable Long stepId
    ) {
        List<RecipePhotoResponse> photos =
                recipePhotoService.getStepPhotos(recipeId, stepId);

        return ResponseEntity.ok(photos);
    }

    @GetMapping("/{recipeId}/photos/{photoId}/file")
    public ResponseEntity<byte[]> getPhotoFile(
            @PathVariable Long recipeId,
            @PathVariable Long photoId
    ) {
        RecipePhotoService.PhotoFile photo =
                recipePhotoService.getPhotoFile(recipeId, photoId);

        return ResponseEntity.ok()
                .header(HttpHeaders.CACHE_CONTROL, "no-store")
                .contentType(MediaType.parseMediaType(photo.contentType()))
                .contentLength(photo.content().length)
                .body(photo.content());
    }
}