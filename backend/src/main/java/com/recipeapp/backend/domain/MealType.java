package com.recipeapp.backend.domain;

import jakarta.persistence.Entity;
import jakarta.persistence.Table;

@Entity
@Table(name = "meal_types")
public class MealType extends CatalogItem {
}
