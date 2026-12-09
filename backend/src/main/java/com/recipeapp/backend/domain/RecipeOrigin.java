package com.recipeapp.backend.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;

// Mesto sa kojim autor povezuje recept (država, region i/ili grad).
// Opciono je i ne predstavlja jedino "zvanično" poreklo recepta.
@Embeddable
public class RecipeOrigin {

    @Column(name = "origin_country", length = 100)
    private String country;

    @Column(name = "origin_region", length = 100)
    private String region;

    @Column(name = "origin_city", length = 100)
    private String city;

    // Koordinate se čuvaju uz recept da se geokodiranje ne bi ponavljalo pri svakom prikazu mape.
    @Column(name = "origin_latitude")
    private Double latitude;

    @Column(name = "origin_longitude")
    private Double longitude;

    protected RecipeOrigin() {
    }

    public RecipeOrigin(String country, String region, String city, Double latitude, Double longitude) {
        this.country = country;
        this.region = region;
        this.city = city;
        this.latitude = latitude;
        this.longitude = longitude;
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

    public boolean hasCoordinates() {
        return latitude != null && longitude != null;
    }
}
