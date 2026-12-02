package com.recipeapp.backend.domain;

import jakarta.persistence.Entity;
import jakarta.persistence.Table;

@Entity
@Table(name = "diet_types")
public class DietType extends CatalogItem {
}
