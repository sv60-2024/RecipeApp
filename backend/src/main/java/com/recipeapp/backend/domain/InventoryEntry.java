package com.recipeapp.backend.domain;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.LocalDate;

@Entity
@Table(name = "inventory_entries")
public class InventoryEntry {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id")
    private User user;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    private Ingredient ingredient;

    private String brand;

    @Column(precision = 19, scale = 6)
    private BigDecimal quantity;

    @Enumerated(EnumType.STRING)
    private QuantityUnit unit;
    private LocalDate expiresOn;

    protected InventoryEntry() {
    }

    public InventoryEntry(User user, Ingredient ingredient, BigDecimal quantity,
                          QuantityUnit unit, LocalDate expiresOn) {
        this(user, ingredient, null, quantity, unit, expiresOn);
    }

    public InventoryEntry(User user, Ingredient ingredient, String brand, BigDecimal quantity,
                          QuantityUnit unit, LocalDate expiresOn) {
        this.user = user;
        update(ingredient, brand, quantity, unit, expiresOn);
    }

    public void update(Ingredient ingredient, String brand, BigDecimal quantity, QuantityUnit unit, LocalDate expiresOn) {
        this.ingredient = ingredient;
        this.brand = brand == null || brand.isBlank() ? null : brand.trim();
        this.quantity = quantity;
        this.unit = unit;
        this.expiresOn = expiresOn;
    }

    public Long getId() {
        return id;
    }

    public String getBrand() {
        return brand;
    }

    public LocalDate getExpiresOn() {
        return expiresOn;
    }

    public Ingredient getIngredient() {
        return ingredient;
    }

    public BigDecimal getQuantity() {
        return quantity;
    }

    public QuantityUnit getUnit() {
        return unit;
    }
}
