package com.recipeapp.backend.controller;

import com.recipeapp.backend.dto.CatalogItemRequest;
import com.recipeapp.backend.dto.CatalogItemResponse;
import com.recipeapp.backend.service.CatalogService;

import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api")
public class CatalogController {

    private final CatalogService catalogService;

    public CatalogController(CatalogService catalogService) {
        this.catalogService = catalogService;
    }

    @GetMapping("/catalogs/{kind}")
    public ResponseEntity<List<CatalogItemResponse>> getAll(
            @PathVariable String kind
    ) {
        return ResponseEntity.ok(catalogService.getAll(kind));
    }

    @PostMapping("/admin/catalogs/{kind}")
    public ResponseEntity<CatalogItemResponse> create(
            @PathVariable String kind,
            @Valid @RequestBody CatalogItemRequest request
    ) {
        CatalogItemResponse response = catalogService.create(kind, request);

        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @PutMapping("/admin/catalogs/{kind}/{id}")
    public ResponseEntity<CatalogItemResponse> update(
            @PathVariable String kind,
            @PathVariable Long id,
            @Valid @RequestBody CatalogItemRequest request
    ) {
        return ResponseEntity.ok(catalogService.update(kind, id, request));
    }

    @DeleteMapping("/admin/catalogs/{kind}/{id}")
    public ResponseEntity<Void> delete(
            @PathVariable String kind,
            @PathVariable Long id
    ) {
        catalogService.delete(kind, id);

        return ResponseEntity.noContent().build();
    }
}
