package com.recipeapp.backend.config;

import com.recipeapp.backend.domain.*;
import com.recipeapp.backend.repository.*;

import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;

import java.util.List;
import java.util.Map;
import java.util.function.Supplier;

// Pri pokretanju upisuje početne vrednosti kataloga iz specifikacije, ali samo u prazne tabele.
@Component
public class CatalogDataInitializer implements CommandLineRunner {

    private final MealTypeRepository mealTypeRepository;
    private final DishTypeRepository dishTypeRepository;
    private final DietTypeRepository dietTypeRepository;
    private final IngredientCategoryRepository ingredientCategoryRepository;
    private final AllergenRepository allergenRepository;
    private final IngredientRepository ingredientRepository;

    public CatalogDataInitializer(
            MealTypeRepository mealTypeRepository,
            DishTypeRepository dishTypeRepository,
            DietTypeRepository dietTypeRepository,
            IngredientCategoryRepository ingredientCategoryRepository,
            AllergenRepository allergenRepository,
            IngredientRepository ingredientRepository
    ) {
        this.mealTypeRepository = mealTypeRepository;
        this.dishTypeRepository = dishTypeRepository;
        this.dietTypeRepository = dietTypeRepository;
        this.ingredientCategoryRepository = ingredientCategoryRepository;
        this.allergenRepository = allergenRepository;
        this.ingredientRepository = ingredientRepository;
    }

    @Override
    public void run(String... args) {

        seed(mealTypeRepository, MealType::new, List.of(
                "Doručak", "Ručak", "Večera", "Glavna jela",
                "Predjela", "Salate", "Deserti", "Pića"
        ));

        seed(dishTypeRepository, DishType::new, List.of(
                "Supa", "Čorba", "Testenina", "Pica", "Sendvič", "Burger", "Rižoto",
                "Jelo od mesa", "Jelo od ribe", "Jelo od povrća", "Pekarski proizvod",
                "Kolač", "Torta", "Palačinke"
        ));

        seed(dietTypeRepository, DietType::new, List.of(
                "Vegetarijanska", "Veganska", "Posna", "Mrsna", "Hrono", "Pesketarijanska"
        ));

        seed(ingredientCategoryRepository, IngredientCategory::new, List.of(
                "Povrće", "Voće", "Meso", "Riba", "Mlečni proizvodi",
                "Žitarice", "Začini", "Orašasti plodovi"
        ));

        seedAllergens();
        seedIngredients();
    }

    private void seedIngredients() {
        for (IngredientCategory category : ingredientCategoryRepository.findAll()) {
            Map<String, QuantityUnit> ingredients = switch (category.getName()) {
                case "Povrće" -> Map.of("Tomato", QuantityUnit.G, "Cucumber", QuantityUnit.PIECE);
                case "Voće" -> Map.of("Apple", QuantityUnit.PIECE, "Lemon", QuantityUnit.PIECE);
                case "Mlečni proizvodi" -> Map.of("Milk", QuantityUnit.ML, "Parmesan", QuantityUnit.G);
                case "Žitarice" -> Map.of("Flour", QuantityUnit.G, "Rice", QuantityUnit.G, "Pasta", QuantityUnit.G);
                case "Začini" -> Map.of("Basil", QuantityUnit.G, "Cinnamon", QuantityUnit.G);
                default -> Map.of();
            };
            ingredients.forEach((name, unit) -> {
                Ingredient ingredient = ingredientRepository.findByName(name).orElseGet(() -> new Ingredient(name));
                if (ingredient.getCategory() == null && ingredient.getDefaultUnit() == null) {
                    ingredient.defineCatalogDetails(category, unit, IngredientType.GENERIC);
                    ingredientRepository.save(ingredient);
                }
            });
        }
    }

    private <T extends CatalogItem> void seed(
            CatalogRepository<T> repository,
            Supplier<T> factory,
            List<String> names
    ) {

        if (repository.count() > 0) {
            return;
        }

        for (String name : names) {
            T item = factory.get();
            item.setName(name);
            repository.save(item);
        }
    }

    private void seedAllergens() {

        if (allergenRepository.count() > 0) {
            return;
        }

        allergenRepository.saveAll(List.of(
                allergen("Gluten", "Pšenica, raž, ječam, ovas, pir"),
                allergen("Rakovi", "Škampi, jastog, rakovice"),
                allergen("Jaja", "Jaja i proizvodi od jaja"),
                allergen("Riba", "Riba i proizvodi od ribe"),
                allergen("Kikiriki", "Kikiriki, kikiriki puter, kikiriki ulje"),
                allergen("Soja", "Soja, sojino mleko, tofu"),
                allergen("Mleko", "Mleko i mlečni proizvodi, uključujući laktozu"),
                allergen("Orašasti plodovi", "Bademi, lešnici, orasi, indijski orah"),
                allergen("Celer", "Celer i proizvodi od celera"),
                allergen("Slačica", "Slačica i senf"),
                allergen("Susam", "Seme susama, tahini"),
                allergen("Sumpor-dioksid i sulfiti", "Česti u vinu i suvom voću"),
                allergen("Lupina", "Lupina i brašno od lupine"),
                allergen("Mekušci", "Školjke, lignje, hobotnica, puževi")
        ));
    }

    private Allergen allergen(String name, String description) {

        Allergen allergen = new Allergen();
        allergen.setName(name);
        allergen.setDescription(description);

        return allergen;
    }
}
