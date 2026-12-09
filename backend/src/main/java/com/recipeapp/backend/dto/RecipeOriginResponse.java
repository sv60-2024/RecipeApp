package com.recipeapp.backend.dto;

public class RecipeOriginResponse {

    private Long recipeId;

    private String country;

    private String region;

    private String city;

    private Double latitude;

    private Double longitude;

    public RecipeOriginResponse() {
    }

    public RecipeOriginResponse(
            Long recipeId,
            String country,
            String region,
            String city,
            Double latitude,
            Double longitude
    ) {
        this.recipeId = recipeId;
        this.country = country;
        this.region = region;
        this.city = city;
        this.latitude = latitude;
        this.longitude = longitude;
    }

    public Long getRecipeId() {
        return recipeId;
    }

    public String getCountry() {
        return country;
    }

    public String getRegion() {
        return region;
    }

    public String getCity() {
        return city;
    }

    public Double getLatitude() {
        return latitude;
    }

    public Double getLongitude() {
        return longitude;
    }
}
