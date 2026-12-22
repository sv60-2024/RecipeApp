package com.recipeapp.backend.dto;

public class RecipePhotoResponse {

    private Long id;
    private Long recipeId;
    private Long recipeStepId;
    private String originalFileName;
    private String contentType;
    private long fileSize;
    private boolean mainPhoto;
    private String url;

    public RecipePhotoResponse() {
    }

    public RecipePhotoResponse(
            Long id,
            Long recipeId,
            Long recipeStepId,
            String originalFileName,
            String contentType,
            long fileSize,
            boolean mainPhoto,
            String url
    ) {
        this.id = id;
        this.recipeId = recipeId;
        this.recipeStepId = recipeStepId;
        this.originalFileName = originalFileName;
        this.contentType = contentType;
        this.fileSize = fileSize;
        this.mainPhoto = mainPhoto;
        this.url = url;
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public Long getRecipeId() {
        return recipeId;
    }

    public void setRecipeId(Long recipeId) {
        this.recipeId = recipeId;
    }

    public Long getRecipeStepId() {
        return recipeStepId;
    }

    public void setRecipeStepId(Long recipeStepId) {
        this.recipeStepId = recipeStepId;
    }

    public String getOriginalFileName() {
        return originalFileName;
    }

    public void setOriginalFileName(String originalFileName) {
        this.originalFileName = originalFileName;
    }

    public String getContentType() {
        return contentType;
    }

    public void setContentType(String contentType) {
        this.contentType = contentType;
    }

    public long getFileSize() {
        return fileSize;
    }

    public void setFileSize(long fileSize) {
        this.fileSize = fileSize;
    }

    public boolean isMainPhoto() {
        return mainPhoto;
    }

    public void setMainPhoto(boolean mainPhoto) {
        this.mainPhoto = mainPhoto;
    }

    public String getUrl() {
        return url;
    }

    public void setUrl(String url) {
        this.url = url;
    }
}