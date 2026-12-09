package com.recipeapp.backend.domain;

import jakarta.persistence.*;

import java.util.Optional;

// Sačuvan rezultat geokodiranja: za jedan naziv mesta pamti koordinate (ili da mesto nije pronađeno),
// da se isti naziv ne bi ponovo slao spoljnom servisu.
@Entity
@Table(name = "geo_locations")
public class GeoLocation {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 300)
    private String query;

    private Double latitude;

    private Double longitude;

    protected GeoLocation() {
    }

    public GeoLocation(String query, Double latitude, Double longitude) {
        this.query = query;
        this.latitude = latitude;
        this.longitude = longitude;
    }

    public Long getId() {
        return id;
    }

    public String getQuery() {
        return query;
    }

    public Optional<Coordinates> getCoordinates() {
        if (latitude == null || longitude == null) {
            return Optional.empty();
        }
        return Optional.of(new Coordinates(latitude, longitude));
    }
}
