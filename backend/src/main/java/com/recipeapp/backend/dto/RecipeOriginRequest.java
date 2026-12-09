package com.recipeapp.backend.dto;

import jakarta.validation.constraints.Size;

public class RecipeOriginRequest {

    @Size(max = 100)
    private String country;

    @Size(max = 100)
    private String region;

    @Size(max = 100)
    private String city;

    public RecipeOriginRequest() {
    }

    public String getCountry() {
        return country;
    }

    public void setCountry(String country) {
        this.country = country;
    }

    public String getRegion() {
        return region;
    }

    public void setRegion(String region) {
        this.region = region;
    }

    public String getCity() {
        return city;
    }

    public void setCity(String city) {
        this.city = city;
    }
}
