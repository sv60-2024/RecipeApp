package com.recipeapp.backend.service;

import com.recipeapp.backend.domain.*;
import com.recipeapp.backend.dto.CatalogItemRequest;
import com.recipeapp.backend.dto.CatalogItemResponse;
import com.recipeapp.backend.repository.*;

import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Map;
import java.util.function.Supplier;

@Service
public class CatalogService {

    // Jedan katalog: njegov repozitorijum i način da se napravi nova prazna stavka.
    private record Catalog<T extends CatalogItem>(
            CatalogRepository<T> repository,
            Supplier<T> factory
    ) {
    }

    private final Map<String, Catalog<?>> catalogs;

    public CatalogService(
            MealTypeRepository mealTypeRepository,
            DishTypeRepository dishTypeRepository,
            DietTypeRepository dietTypeRepository,
            IngredientCategoryRepository ingredientCategoryRepository,
            AllergenRepository allergenRepository
    ) {
        this.catalogs = Map.of(
                "meal-types", new Catalog<>(mealTypeRepository, MealType::new),
                "dish-types", new Catalog<>(dishTypeRepository, DishType::new),
                "diet-types", new Catalog<>(dietTypeRepository, DietType::new),
                "ingredient-categories", new Catalog<>(ingredientCategoryRepository, IngredientCategory::new),
                "allergens", new Catalog<>(allergenRepository, Allergen::new)
        );
    }

    @Transactional(readOnly = true)
    public List<CatalogItemResponse> getAll(String kind) {

        return findCatalog(kind).repository()
                .findAll(Sort.by("id"))
                .stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional
    public CatalogItemResponse create(String kind, CatalogItemRequest request) {
        return create(findCatalog(kind), request);
    }

    @Transactional
    public CatalogItemResponse update(String kind, Long id, CatalogItemRequest request) {
        return update(findCatalog(kind), id, request);
    }

    @Transactional
    public void delete(String kind, Long id) {

        CatalogRepository<?> repository = findCatalog(kind).repository();

        if (!repository.existsById(id)) {
            throw notFound();
        }

        try {
            repository.deleteById(id);
            repository.flush();
        } catch (DataIntegrityViolationException e) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT, "Item is used by other data and cannot be deleted"
            );
        }
    }

    private <T extends CatalogItem> CatalogItemResponse create(
            Catalog<T> catalog,
            CatalogItemRequest request
    ) {

        String name = request.getName().trim();

        if (catalog.repository().existsByNameIgnoreCase(name)) {
            throw duplicateName();
        }

        T item = catalog.factory().get();
        fill(item, name, request.getDescription());

        return toResponse(catalog.repository().save(item));
    }

    private <T extends CatalogItem> CatalogItemResponse update(
            Catalog<T> catalog,
            Long id,
            CatalogItemRequest request
    ) {

        T item = catalog.repository().findById(id)
                .orElseThrow(this::notFound);

        String name = request.getName().trim();

        if (catalog.repository().existsByNameIgnoreCaseAndIdNot(name, id)) {
            throw duplicateName();
        }

        fill(item, name, request.getDescription());

        return toResponse(catalog.repository().save(item));
    }

    private void fill(CatalogItem item, String name, String description) {

        item.setName(name);

        if (item instanceof Allergen allergen) {
            allergen.setDescription(
                    description == null || description.isBlank() ? null : description.trim()
            );
        }
    }

    private CatalogItemResponse toResponse(CatalogItem item) {

        String description = item instanceof Allergen allergen
                ? allergen.getDescription()
                : null;

        return new CatalogItemResponse(item.getId(), item.getName(), description);
    }

    private Catalog<?> findCatalog(String kind) {

        Catalog<?> catalog = catalogs.get(kind);

        if (catalog == null) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND, "Unknown catalog: " + kind
            );
        }

        return catalog;
    }

    private ResponseStatusException notFound() {
        return new ResponseStatusException(HttpStatus.NOT_FOUND, "Item not found");
    }

    private ResponseStatusException duplicateName() {
        return new ResponseStatusException(
                HttpStatus.CONFLICT, "An item with this name already exists"
        );
    }
}
