package com.recipeapp.backend.service;

import com.recipeapp.backend.domain.Ingredient;
import com.recipeapp.backend.domain.InventoryEntry;
import com.recipeapp.backend.domain.User;
import com.recipeapp.backend.dto.IngredientCatalogResponse;
import com.recipeapp.backend.dto.InventoryEntryRequest;
import com.recipeapp.backend.dto.InventoryEntryResponse;
import com.recipeapp.backend.repository.IngredientRepository;
import com.recipeapp.backend.repository.InventoryRepository;
import com.recipeapp.backend.repository.UserRepository;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
@Transactional(readOnly = true)
public class InventoryService {

    private final IngredientRepository ingredients;
    private final InventoryRepository inventory;
    private final UserRepository users;

    public InventoryService(IngredientRepository ingredients, InventoryRepository inventory, UserRepository users) {
        this.ingredients = ingredients;
        this.inventory = inventory;
        this.users = users;
    }

    public List<IngredientCatalogResponse> searchIngredients(String name) {
        return ingredients.findByNameContainingIgnoreCaseOrderByNameAscIdAsc(name.trim())
                .stream().map(IngredientCatalogResponse::from).toList();
    }

    public List<InventoryEntryResponse> list(String username) {
        User user = activeUser(username);
        return inventory.findByUserOrderByIdAsc(user).stream().map(InventoryEntryResponse::from).toList();
    }

    @Transactional
    public InventoryEntryResponse add(String username, InventoryEntryRequest request) {
        User user = activeUser(username);
        Ingredient ingredient = findIngredient(request.ingredientId());
        var entry = new InventoryEntry(user, ingredient, request.brand(), request.quantity(), request.unit(),
                request.expiresOn());
        return InventoryEntryResponse.from(inventory.save(entry));
    }

    @Transactional
    public InventoryEntryResponse update(String username, Long id, InventoryEntryRequest request) {
        InventoryEntry entry = ownedEntry(username, id);
        entry.update(findIngredient(request.ingredientId()), request.brand(), request.quantity(),
                request.unit(), request.expiresOn());
        return InventoryEntryResponse.from(entry);
    }

    @Transactional
    public void delete(String username, Long id) {
        inventory.delete(ownedEntry(username, id));
    }

    private InventoryEntry ownedEntry(String username, Long id) {
        User user = activeUser(username);
        return inventory.findByIdAndUser(id, user)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Inventory entry not found"));
    }

    private Ingredient findIngredient(Long id) {
        return ingredients.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Ingredient not found"));
    }

    private User activeUser(String username) {
        User user = users.findByUsername(username)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "User not found"));
        if (!user.isEnabled()) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Account is not activated");
        }
        return user;
    }
}
