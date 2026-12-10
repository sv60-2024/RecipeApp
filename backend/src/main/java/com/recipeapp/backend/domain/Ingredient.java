package com.recipeapp.backend.domain;

import jakarta.persistence.*;

import java.util.HashSet;
import java.util.Set;

@Entity
@Table(name = "ingredients")
public class Ingredient {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true)
    private String name;

    @ManyToOne(fetch = FetchType.LAZY)
    private IngredientCategory category;

    @Enumerated(EnumType.STRING)
    private QuantityUnit defaultUnit;

    @Enumerated(EnumType.STRING)
    private IngredientType type;

    // Alergeni koje namirnica sadrži (npr. mleko -> Mleko, pšenično brašno -> Gluten).
    @ManyToMany
    @JoinTable(
            name = "ingredient_allergens",
            joinColumns = @JoinColumn(name = "ingredient_id"),
            inverseJoinColumns = @JoinColumn(name = "allergen_id")
    )
    private Set<Allergen> allergens = new HashSet<>();

    protected Ingredient() {
    }

    public Ingredient(String name) {
        this.name = name;
    }

    public Long getId() {
        return id;
    }

    public String getName() {
        return name;
    }

    public IngredientCategory getCategory() {
        return category;
    }

    public QuantityUnit getDefaultUnit() {
        return defaultUnit;
    }

    public IngredientType getType() {
        return type == null ? IngredientType.GENERIC : type;
    }

    public void defineCatalogDetails(IngredientCategory category, QuantityUnit defaultUnit, IngredientType type) {
        this.category = category;
        this.defaultUnit = defaultUnit;
        this.type = type;
    }

    public Set<Allergen> getAllergens() {
        return allergens;
    }

    public void setAllergens(Set<Allergen> allergens) {
        this.allergens.clear();
        this.allergens.addAll(allergens);
    }
}
