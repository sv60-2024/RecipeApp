package com.recipeapp.backend.service;

import com.recipeapp.backend.domain.Recipe;
import com.recipeapp.backend.domain.RecipePhoto;
import com.recipeapp.backend.domain.RecipeStep;
import com.recipeapp.backend.dto.RecipePhotoResponse;
import com.recipeapp.backend.repository.RecipePhotoRepository;
import com.recipeapp.backend.repository.RecipeRepository;
import com.recipeapp.backend.repository.RecipeStepRepository;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import javax.imageio.ImageIO;
import java.awt.image.BufferedImage;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.List;
import java.util.UUID;

@Service
public class RecipePhotoService {

    private static final Logger logger =
            LoggerFactory.getLogger(RecipePhotoService.class);

    private static final long MAX_FILE_SIZE = 10L * 1024 * 1024;

    private final RecipePhotoRepository recipePhotoRepository;
    private final RecipeRepository recipeRepository;
    private final RecipeStepRepository recipeStepRepository;

    private final Path uploadDirectory = Paths.get(
            "uploads",
            "recipe-photos"
    ).toAbsolutePath().normalize();

    public RecipePhotoService(
            RecipePhotoRepository recipePhotoRepository,
            RecipeRepository recipeRepository,
            RecipeStepRepository recipeStepRepository
    ) {
        this.recipePhotoRepository = recipePhotoRepository;
        this.recipeRepository = recipeRepository;
        this.recipeStepRepository = recipeStepRepository;
    }

    @Transactional
    public RecipePhotoResponse uploadRecipePhoto(
            Long recipeId,
            MultipartFile file,
            boolean mainPhoto,
            String username
    ) {
        Recipe recipe = findRecipe(recipeId);

        verifyAuthor(recipe, username);
        validateImage(file);

        if (mainPhoto
                && recipePhotoRepository.existsByRecipeIdAndMainPhotoTrue(recipeId)) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Recipe already has a main photo"
            );
        }

        return savePhoto(recipe, null, file, mainPhoto);
    }

    @Transactional
    public RecipePhotoResponse uploadStepPhoto(
            Long recipeId,
            Long stepId,
            MultipartFile file,
            String username
    ) {
        Recipe recipe = findRecipe(recipeId);

        verifyAuthor(recipe, username);

        RecipeStep step = recipeStepRepository.findById(stepId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Recipe step not found"
                ));

        if (!step.getRecipe().getId().equals(recipeId)) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Step does not belong to this recipe"
            );
        }

        validateImage(file);

        return savePhoto(recipe, step, file, false);
    }

    @Transactional(readOnly = true)
    public List<RecipePhotoResponse> getRecipePhotos(Long recipeId) {
        findRecipe(recipeId);

        return recipePhotoRepository
                .findByRecipeIdAndRecipeStepIsNullOrderByIdAsc(recipeId)
                .stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<RecipePhotoResponse> getStepPhotos(
            Long recipeId,
            Long stepId
    ) {
        findRecipe(recipeId);

        RecipeStep step = recipeStepRepository.findById(stepId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Recipe step not found"
                ));

        if (!step.getRecipe().getId().equals(recipeId)) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Step does not belong to this recipe"
            );
        }

        return recipePhotoRepository
                .findByRecipeStepIdOrderByIdAsc(stepId)
                .stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public PhotoFile getPhotoFile(Long recipeId, Long photoId) {
        RecipePhoto photo = recipePhotoRepository.findById(photoId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Photo not found"
                ));

        if (!photo.getRecipe().getId().equals(recipeId)) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Photo not found for this recipe"
            );
        }

        Path filePath = uploadDirectory
                .resolve(photo.getFileName())
                .normalize();

        if (!filePath.startsWith(uploadDirectory)) {
            throw new ResponseStatusException(
                    HttpStatus.INTERNAL_SERVER_ERROR,
                    "Invalid photo storage path"
            );
        }

        try {
            byte[] content = Files.readAllBytes(filePath);

            return new PhotoFile(
                    content,
                    photo.getContentType()
            );
        } catch (IOException e) {
            throw new ResponseStatusException(
                    HttpStatus.INTERNAL_SERVER_ERROR,
                    "Failed to read photo"
            );
        }
    }

    @Transactional(propagation = Propagation.MANDATORY)
    public void deletePhotosForRecipe(Long recipeId) {
        List<RecipePhoto> photos =
                recipePhotoRepository.findByRecipeId(recipeId);

        deletePhotos(photos);
    }

    @Transactional(propagation = Propagation.MANDATORY)
    public void removeReportedPhoto(Long photoId) {
        recipePhotoRepository.findForUpdateById(photoId)
                .ifPresent(photo -> deletePhotos(List.of(photo)));
    }

    @Transactional(propagation = Propagation.MANDATORY)
    public void deletePhotosForSteps(Long recipeId) {
        List<RecipePhoto> photos =
                recipePhotoRepository.findByRecipeId(recipeId)
                        .stream()
                        .filter(photo -> photo.getRecipeStep() != null)
                        .toList();

        deletePhotos(photos);
    }

    private void deletePhotos(List<RecipePhoto> photos) {
        if (photos.isEmpty()) {
            return;
        }

        List<Path> filePaths = photos.stream()
                .map(photo -> uploadDirectory.resolve(
                        photo.getFileName()
                ).normalize())
                .toList();

        recipePhotoRepository.deleteAll(photos);
        recipePhotoRepository.flush();

        TransactionSynchronizationManager.registerSynchronization(
                new TransactionSynchronization() {
                    @Override
                    public void afterCommit() {
                        for (Path filePath : filePaths) {
                            deleteFileQuietly(filePath);
                        }
                    }
                }
        );
    }

    private RecipePhotoResponse savePhoto(
            Recipe recipe,
            RecipeStep step,
            MultipartFile file,
            boolean mainPhoto
    ) {
        String contentType = file.getContentType();

        String extension = "image/jpeg".equals(contentType)
                ? ".jpg"
                : ".png";

        String fileName = UUID.randomUUID() + extension;

        Path filePath = uploadDirectory
                .resolve(fileName)
                .normalize();

        try {
            Files.createDirectories(uploadDirectory);

            try (var input = file.getInputStream()) {
                Files.copy(input, filePath);
            }

            String originalName = file.getOriginalFilename();

            if (originalName != null && originalName.length() > 255) {
                originalName = originalName.substring(
                        originalName.length() - 255
                );
            }

            RecipePhoto photo = new RecipePhoto(
                    recipe,
                    step,
                    fileName,
                    originalName,
                    contentType,
                    file.getSize(),
                    mainPhoto
            );

            RecipePhoto saved = recipePhotoRepository.save(photo);

            registerRollbackCleanup(filePath);

            return toResponse(saved);

        } catch (IOException e) {
            deleteFileQuietly(filePath);

            throw new ResponseStatusException(
                    HttpStatus.INTERNAL_SERVER_ERROR,
                    "Failed to save recipe photo"
            );
        } catch (RuntimeException e) {
            deleteFileQuietly(filePath);
            throw e;
        }
    }

    private void registerRollbackCleanup(Path filePath) {
        TransactionSynchronizationManager.registerSynchronization(
                new TransactionSynchronization() {
                    @Override
                    public void afterCompletion(int status) {
                        if (status != STATUS_COMMITTED) {
                            deleteFileQuietly(filePath);
                        }
                    }
                }
        );
    }

    private void validateImage(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Image file cannot be empty"
            );
        }

        if (file.getSize() > MAX_FILE_SIZE) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Maximum image size is 10 MB"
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
        } catch (IOException e) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Failed to read image file"
            );
        }
    }

    private Recipe findRecipe(Long recipeId) {
        return recipeRepository.findById(recipeId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Recipe not found"
                ));
    }

    private void verifyAuthor(Recipe recipe, String username) {
        if (!recipe.getAuthor().getUsername().equals(username)) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "You can only upload photos to your own recipes"
            );
        }
    }

    private RecipePhotoResponse toResponse(RecipePhoto photo) {
        Long stepId = photo.getRecipeStep() == null
                ? null
                : photo.getRecipeStep().getId();

        String url = "/api/recipes/"
                + photo.getRecipe().getId()
                + "/photos/"
                + photo.getId()
                + "/file";

        return new RecipePhotoResponse(
                photo.getId(),
                photo.getRecipe().getId(),
                stepId,
                photo.getOriginalFileName(),
                photo.getContentType(),
                photo.getFileSize(),
                photo.isMainPhoto(),
                url
        );
    }

    private void deleteFileQuietly(Path filePath) {
        try {
            if (filePath.startsWith(uploadDirectory)) {
                Files.deleteIfExists(filePath);
            }
        } catch (IOException e) {
            logger.warn(
                    "Could not delete recipe photo file: {}",
                    filePath,
                    e
            );
        }
    }

    public record PhotoFile(
            byte[] content,
            String contentType
    ) {
    }
}
