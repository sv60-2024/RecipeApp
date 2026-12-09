package com.recipeapp.backend.service;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.recipeapp.backend.domain.Coordinates;
import com.recipeapp.backend.domain.GeoLocation;
import com.recipeapp.backend.repository.GeoLocationRepository;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import org.springframework.web.server.ResponseStatusException;

import java.util.Locale;
import java.util.Optional;

// Pretvara naziv mesta (npr. "Novi Sad, Srbija") u koordinate preko servisa Nominatim (OpenStreetMap).
// Svaki rezultat se čuva u bazi, pa se isti naziv servisu šalje samo jednom.
@Service
public class GeocodingService {

    private static final String NOMINATIM_URL = "https://nominatim.openstreetmap.org/search";

    // Nominatim dozvoljava najviše jedan zahtev u sekundi.
    private static final long MIN_DELAY_MS = 1100;

    private final GeoLocationRepository geoLocationRepository;
    private final RestClient restClient;

    private long lastRequestAt = 0;

    public GeocodingService(
            GeoLocationRepository geoLocationRepository,
            @Value("${app.geocoding.user-agent}") String userAgent
    ) {
        this.geoLocationRepository = geoLocationRepository;
        this.restClient = RestClient.builder()
                .baseUrl(NOMINATIM_URL)
                .defaultHeader(HttpHeaders.USER_AGENT, userAgent)
                .build();
    }

    // Svoja transakcija: rezultat se čuva i kad pozivalac posle odustane ili prijavi grešku,
    // a greška ovde ne kvari transakciju pozivaoca.
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public Optional<Coordinates> geocode(String place) {

        String query = normalize(place);

        if (query.isEmpty()) {
            return Optional.empty();
        }

        Optional<GeoLocation> saved = geoLocationRepository.findByQuery(query);

        if (saved.isPresent()) {
            return saved.get().getCoordinates();
        }

        Optional<Coordinates> found = askNominatim(query);

        geoLocationRepository.save(new GeoLocation(
                query,
                found.map(Coordinates::latitude).orElse(null),
                found.map(Coordinates::longitude).orElse(null)
        ));

        return found;
    }

    private synchronized Optional<Coordinates> askNominatim(String query) {

        waitForRateLimit();

        try {
            NominatimPlace[] places = restClient.get()
                    .uri(uriBuilder -> uriBuilder
                            .queryParam("q", query)
                            .queryParam("format", "jsonv2")
                            .queryParam("limit", 1)
                            .build())
                    .retrieve()
                    .body(NominatimPlace[].class);

            if (places == null || places.length == 0) {
                return Optional.empty();
            }

            return Optional.of(new Coordinates(
                    Double.parseDouble(places[0].lat()),
                    Double.parseDouble(places[0].lon())
            ));
        } catch (RestClientException | NumberFormatException e) {
            throw new ResponseStatusException(
                    HttpStatus.SERVICE_UNAVAILABLE, "Geocoding service is not available"
            );
        }
    }

    private void waitForRateLimit() {

        long waitMs = lastRequestAt + MIN_DELAY_MS - System.currentTimeMillis();

        if (waitMs > 0) {
            try {
                Thread.sleep(waitMs);
            } catch (InterruptedException e) {
                Thread.currentThread().interrupt();
            }
        }

        lastRequestAt = System.currentTimeMillis();
    }

    // "  Novi   Sad " i "novi sad" su isto mesto, pa se čuvaju pod istim ključem.
    private String normalize(String place) {

        if (place == null) {
            return "";
        }

        return place.trim().replaceAll("\\s+", " ").toLowerCase(Locale.ROOT);
    }

    // Iz odgovora Nominatim-a čitamo samo koordinate; ostala polja se zanemaruju.
    @JsonIgnoreProperties(ignoreUnknown = true)
    record NominatimPlace(String lat, String lon) {
    }
}
