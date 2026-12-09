package com.recipeapp.backend.dto;

public class MapRecipeResponse {

    private Long recipeId;

    private String name;

    private String author;

    private String location;

    private double latitude;

    private double longitude;

    private Double averageRating;

    private long ratingCount;

    public MapRecipeResponse() {
    }

    public MapRecipeResponse(
            Long recipeId,
            String name,
            String author,
            String location,
            double latitude,
            double longitude,
            Double averageRating,
            long ratingCount
    ) {
        this.recipeId = recipeId;
        this.name = name;
        this.author = author;
        this.location = location;
        this.latitude = latitude;
        this.longitude = longitude;
        this.averageRating = averageRating;
        this.ratingCount = ratingCount;
    }

    public Long getRecipeId() {
        return recipeId;
    }

    public String getName() {
        return name;
    }

    public String getAuthor() {
        return author;
    }

    public String getLocation() {
        return location;
    }

    public double getLatitude() {
        return latitude;
    }

    public double getLongitude() {
        return longitude;
    }

    public Double getAverageRating() {
        return averageRating;
    }

    public long getRatingCount() {
        return ratingCount;
    }
}
