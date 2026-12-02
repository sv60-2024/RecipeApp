package com.recipeapp.backend.domain;

import jakarta.persistence.Entity;
import jakarta.persistence.Table;

@Entity
@Table(name = "dish_types")
public class DishType extends CatalogItem {
}
