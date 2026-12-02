package com.recipeapp.backend.config;

import com.recipeapp.backend.domain.*;
import com.recipeapp.backend.repository.*;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;
import java.math.BigDecimal;
import java.time.*;
import static com.recipeapp.backend.domain.QuantityUnit.*;

// Explicit opt-in data for local demonstrations; existing records are never reset.
@Component
@Profile("home-demo")
public class HomeDemoData implements CommandLineRunner {
    private final UserRepository userRepository;
    private final IngredientRepository ingredientRepository;
    private final RecipeRepository recipeRepository;
    private final RecipeRatingRepository recipeRatingRepository;
    private final InventoryRepository inventoryRepository;
    private final PasswordEncoder passwordEncoder;
    private final Clock clock;
    private final String password;
    public HomeDemoData(UserRepository userRepository, IngredientRepository ingredientRepository, RecipeRepository recipeRepository,
        RecipeRatingRepository recipeRatingRepository, InventoryRepository inventoryRepository, PasswordEncoder passwordEncoder, Clock clock,
        @Value("${app.home.demo-password:HomeDemo123!}") String password) {
        this.userRepository = userRepository;
        this.ingredientRepository = ingredientRepository;
        this.recipeRepository = recipeRepository;
        this.recipeRatingRepository = recipeRatingRepository;
        this.inventoryRepository = inventoryRepository;
        this.passwordEncoder = passwordEncoder;
        this.clock = clock;
        this.password = password;
    }

    @Override
    @Transactional
    public void run(String... args) {
        User marko = user("home_demo_marko");
        User other = user("home_demo_other");
        Ingredient pasta = ingredient("Pasta"), tomato = ingredient("Tomato"), basil = ingredient("Basil"),
            chickpeas = ingredient("Chickpeas"), cucumber = ingredient("Cucumber"), lemon = ingredient("Lemon"),
            rice = ingredient("Rice"), parmesan = ingredient("Parmesan"), flour = ingredient("Flour"),
            apple = ingredient("Apple"), milk = ingredient("Milk"), cinnamon = ingredient("Cinnamon");

        Recipe risotto = recipe(marko, "Vegetable risotto", "Creamy rice with vegetables and parmesan.", 35, 2, 5);
        if (risotto.getId() == null) {
            risotto.addIngredient(rice, n("200"), G);
            risotto.addIngredient(tomato, n("100"), G);
            risotto.addIngredient(parmesan, n("50"), G);
            recipeRepository.save(risotto);
        }
        Recipe pancakes = recipe(marko, "Apple and cinnamon pancakes", "Soft pancakes with apple and cinnamon.", 25, 4, 3);
        if (pancakes.getId() == null) {
            pancakes.addIngredient(flour, n("250"), G);
            pancakes.addIngredient(apple, n("2"), PIECE);
            pancakes.addIngredient(milk, n("300"), ML);
            pancakes.addIngredient(cinnamon, n("2"), G);
            recipeRepository.save(pancakes);
        }
        Recipe tomatoPasta = recipe(other, "Tomato pasta", "Pasta with tomato sauce and basil.", 20, 2, 1);
        if (tomatoPasta.getId() == null) {
            tomatoPasta.addIngredient(pasta, n("200"), G);
            tomatoPasta.addIngredient(tomato, n("300"), G);
            tomatoPasta.addIngredient(basil, n("10"), G);
            recipeRepository.save(tomatoPasta);
        }
        Recipe salad = recipe(other, "Chickpea salad", "Chickpeas, cucumber and tomato with lemon.", 15, 2, 0);
        if (salad.getId() == null) {
            salad.addIngredient(chickpeas, n("250"), G);
            salad.addIngredient(cucumber, n("1"), PIECE);
            salad.addIngredient(tomato, n("200"), G);
            salad.addIngredient(lemon, n("1"), PIECE);
            recipeRepository.save(salad);
        }
        Instant month = LocalDate.now(clock).withDayOfMonth(1).minusMonths(1).atStartOfDay(clock.getZone()).toInstant();
        rate(pancakes, marko, 5, month.plusSeconds(86400));
        rate(pancakes, other, 4, month.plusSeconds(172800));
        rate(tomatoPasta, marko, 4, month.plusSeconds(86400));
        rate(tomatoPasta, other, 4, month.plusSeconds(172800));
        rate(risotto, marko, 3, month.plusSeconds(86400));
        rate(risotto, other, 3, month.plusSeconds(172800));
        rate(salad, marko, 5, clock.instant());
        stock(marko, pasta, "200", G);
        stock(marko, tomato, "0.5", KG);
        stock(marko, basil, "20", G);
        stock(marko, chickpeas, "300", G);
        stock(marko, cucumber, "1", PIECE);
        stock(marko, lemon, "1", PIECE);
    }

    private User user(String username) {
        return userRepository.findByUsername(username).orElseGet(() -> {
            User user = new User(username, username + "@example.invalid", passwordEncoder.encode(password));
            user.setEnabled(true);
            user.setRegion("Novi Sad");
            return userRepository.save(user);
        });
    }
    private Ingredient ingredient(String name) {
        return ingredientRepository.findByName(name).orElseGet(() -> ingredientRepository.save(new Ingredient(name)));
    }
    private Recipe recipe(User author, String name, String description, int minutes, int servings, int daysAgo) {
        return recipeRepository.findByAuthor_UsernameAndName(author.getUsername(), name)
            .orElseGet(() -> new Recipe(name, description, author, minutes, servings,
                daysAgo == 0 ? clock.instant().minusSeconds(60) :
                    LocalDate.now(clock).withDayOfMonth(1).minusMonths(1).minusDays(daysAgo)
                        .atStartOfDay(clock.getZone()).toInstant()));
    }
    private void rate(Recipe recipe, User user, int value, Instant when) {
        if (!recipeRatingRepository.existsByRecipeAndUser(recipe, user)) recipeRatingRepository.save(new RecipeRating(recipe, user, value, when));
    }
    private void stock(User user, Ingredient ingredient, String quantity, QuantityUnit unit) {
        if (!inventoryRepository.existsByUserAndIngredient(user, ingredient))
            inventoryRepository.save(new InventoryEntry(user, ingredient, n(quantity), unit, null));
    }
    private BigDecimal n(String value) { return new BigDecimal(value); }
}
