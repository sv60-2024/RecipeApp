package com.recipeapp.backend.controller;

import com.recipeapp.backend.dto.IngredientCatalogResponse;
import com.recipeapp.backend.dto.InventoryEntryRequest;
import com.recipeapp.backend.dto.InventoryEntryResponse;
import com.recipeapp.backend.service.InventoryService;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api")
public class InventoryController {

    private final InventoryService inventory;

    public InventoryController(InventoryService inventory) {
        this.inventory = inventory;
    }

    @GetMapping("/ingredients")
    public List<IngredientCatalogResponse> searchIngredients(@RequestParam(defaultValue = "") String name) {
        return inventory.searchIngredients(name);
    }

    @GetMapping("/inventory")
    public List<InventoryEntryResponse> list(Authentication authentication) {
        return inventory.list(authentication.getName());
    }

    @PostMapping("/inventory")
    @ResponseStatus(HttpStatus.CREATED)
    public InventoryEntryResponse add(Authentication authentication, @Valid @RequestBody InventoryEntryRequest request) {
        return inventory.add(authentication.getName(), request);
    }

    @PutMapping("/inventory/{id}")
    public InventoryEntryResponse update(Authentication authentication, @PathVariable Long id,
                                         @Valid @RequestBody InventoryEntryRequest request) {
        return inventory.update(authentication.getName(), id, request);
    }

    @DeleteMapping("/inventory/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(Authentication authentication, @PathVariable Long id) {
        inventory.delete(authentication.getName(), id);
    }
}
