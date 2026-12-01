package com.recipeapp.backend.dto;

import jakarta.validation.constraints.Size;

public class UpdateProfileRequest {

    @Size(max = 255)
    private String region;

    @Size(max = 2000)
    private String bio;

    public UpdateProfileRequest() {
    }

    public UpdateProfileRequest(String region, String bio) {
        this.region = region;
        this.bio = bio;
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
}