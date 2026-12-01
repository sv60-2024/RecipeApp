package com.recipeapp.backend.dto;

public class UserProfileResponse {

    private String username;
    private String region;
    private String bio;
    private String profilePictureUrl;
    private int publishedRecipeCount;

    public UserProfileResponse() {
    }

    public UserProfileResponse(
            String username,
            String region,
            String bio,
            String profilePictureUrl,
            int publishedRecipeCount
    ) {
        this.username = username;
        this.region = region;
        this.bio = bio;
        this.profilePictureUrl = profilePictureUrl;
        this.publishedRecipeCount = publishedRecipeCount;
    }

    public String getUsername() {
        return username;
    }

    public void setUsername(String username) {
        this.username = username;
    }

    public String getRegion() {
        return region;
    }

    public void setRegion(String region) {
        this.region = region;
    }

    public String getBio() {
        return bio;
    }

    public void setBio(String bio) {
        this.bio = bio;
    }

    public String getProfilePictureUrl() {
        return profilePictureUrl;
    }

    public void setProfilePictureUrl(String profilePictureUrl) {
        this.profilePictureUrl = profilePictureUrl;
    }

    public int getPublishedRecipeCount() {
        return publishedRecipeCount;
    }

    public void setPublishedRecipeCount(int publishedRecipeCount) {
        this.publishedRecipeCount = publishedRecipeCount;
    }
}