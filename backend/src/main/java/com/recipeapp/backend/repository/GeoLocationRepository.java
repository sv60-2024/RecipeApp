package com.recipeapp.backend.repository;

import com.recipeapp.backend.domain.GeoLocation;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface GeoLocationRepository extends JpaRepository<GeoLocation, Long> {

    Optional<GeoLocation> findByQuery(String query);
}
