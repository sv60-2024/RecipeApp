package com.recipeapp.backend;

import com.jayway.jsonpath.JsonPath;
import com.recipeapp.backend.config.HomeDemoData;
import com.recipeapp.backend.domain.*;
import com.recipeapp.backend.repository.*;
import org.junit.jupiter.api.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Primary;
import org.springframework.context.annotation.Import;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import java.math.BigDecimal;
import java.net.URI;
import java.net.http.*;
import java.time.*;
import java.util.*;
import static org.assertj.core.api.Assertions.assertThat;
import static com.recipeapp.backend.domain.QuantityUnit.*;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@ActiveProfiles("test")
@Import(HomeApiTests.TimeConfig.class)
class HomeApiTests {
    @TestConfiguration
    static class TimeConfig {
        @Bean @Primary Clock testClock() {
            return Clock.fixed(Instant.parse("2027-01-15T12:00:00Z"), ZoneId.of("Europe/Belgrade"));
        }
    }
    @Value("${local.server.port}") int port;
    @Autowired UserRepository users;
    @Autowired IngredientRepository ingredients;
    @Autowired RecipeRepository recipes;
    @Autowired RecipeRatingRepository ratings;
    @Autowired InventoryRepository inventory;
    @Autowired PasswordEncoder encoder;
    @Autowired Clock clock;
    final HttpClient client = HttpClient.newHttpClient();
    User marko, other;
    Ingredient flour, milk;

    @BeforeEach void setUp() {
        ratings.deleteAll(); inventory.deleteAll(); recipes.deleteAll(); ingredients.deleteAll(); users.deleteAll();
        marko = user("marko"); other = user("other");
        flour = ingredients.save(new Ingredient("Flour"));
        milk = ingredients.save(new Ingredient("Milk"));
    }
    User user(String name) {
        User value = new User(name, name+"@example.invalid", encoder.encode("test-password"));
        value.setEnabled(true); return users.save(value);
    }
    Recipe recipe(String name, Instant when, Ingredient ingredient, String amount, QuantityUnit unit) {
        Recipe value = new Recipe(name, "Description", other, 20, 2, when);
        if (ingredient != null) value.addIngredient(ingredient, new BigDecimal(amount), unit);
        return recipes.save(value);
    }
    Recipe recipe(String name) { return recipe(name, Instant.parse("2026-11-01T00:00:00Z"), flour, "100", G); }
    void rate(Recipe recipe, User user, int value, String when) {
        ratings.save(new RecipeRating(recipe, user, value, Instant.parse(when)));
    }
    void stock(User user, Ingredient ingredient, String quantity, QuantityUnit unit, LocalDate expiry) {
        inventory.save(new InventoryEntry(user, ingredient, new BigDecimal(quantity), unit, expiry));
    }
    HttpResponse<String> request(String path, String token) throws Exception {
        return request("GET", path, token, null);
    }
    HttpResponse<String> request(String method, String path, String token, String json) throws Exception {
        var builder = HttpRequest.newBuilder(URI.create("http://localhost:" + port + path));
        if (json == null) {
            builder.method(method, HttpRequest.BodyPublishers.noBody());
        } else {
            builder.header("Content-Type", "application/json")
                    .method(method, HttpRequest.BodyPublishers.ofString(json));
        }
        if (token != null) builder.header("Authorization", "Bearer "+token);
        return client.send(builder.build(), HttpResponse.BodyHandlers.ofString());
    }
    String login(String username) throws Exception {
        var request = HttpRequest.newBuilder(URI.create("http://localhost:"+port+"/api/auth/login"))
            .header("Content-Type", "application/json")
            .POST(HttpRequest.BodyPublishers.ofString("{\"usernameOrEmail\":\""+username+"\",\"password\":\"test-password\"}" )).build();
        var result = client.send(request, HttpResponse.BodyHandlers.ofString());
        assertThat(result.statusCode()).isEqualTo(200);
        return JsonPath.read(result.body(), "$.token");
    }
    List<String> names(HttpResponse<String> response) {
        assertThat(response.statusCode()).isEqualTo(200);
        return JsonPath.read(response.body(), "$.recipes[*].recipe.name");
    }

    @Test void inventoryUsesTheExistingCatalogAndKeepsEntriesPrivate() throws Exception {
        String markoToken = login("marko");
        String otherToken = login("other");
        var search = request("/api/ingredients?name=LOU", markoToken);
        assertThat(search.statusCode()).isEqualTo(200);
        assertThat((List<String>) JsonPath.read(search.body(), "$[*].name"))
                .containsExactly("Flour");

        String draft = "{\"ingredientId\":" + flour.getId() + "}";
        var added = request("POST", "/api/inventory", markoToken, draft);
        assertThat(added.statusCode()).isEqualTo(201);
        Number id = JsonPath.read(added.body(), "$.id");
        assertThat((Object) JsonPath.read(added.body(), "$.quantity")).isNull();
        assertThat((List<Integer>) JsonPath.read(request("/api/inventory", markoToken).body(), "$[*].id"))
                .containsExactly(id.intValue());
        assertThat((List<?>) JsonPath.read(request("/api/inventory", otherToken).body(), "$")).isEmpty();
        assertThat(request("/api/inventory", null).statusCode()).isEqualTo(401);
        assertThat(request("PUT", "/api/inventory/" + id, otherToken, draft).statusCode()).isEqualTo(404);
        assertThat(request("DELETE", "/api/inventory/" + id, otherToken, null).statusCode()).isEqualTo(404);

        Recipe bread = recipe("Bread");
        assertThat(names(request("/api/home/cookable", markoToken))).isEmpty();
        String stocked = "{\"ingredientId\":" + flour.getId()
                + ",\"brand\":\"Mill\",\"quantity\":250,\"unit\":\"G\",\"expiresOn\":\"2027-02-01\"}";
        var updated = request("PUT", "/api/inventory/" + id, markoToken, stocked);
        assertThat(updated.statusCode()).isEqualTo(200);
        assertThat((String) JsonPath.read(updated.body(), "$.brand")).isEqualTo("Mill");
        assertThat(names(request("/api/home/cookable", markoToken))).containsExactly(bread.getName());

        assertThat(request("DELETE", "/api/inventory/" + id, markoToken, null).statusCode()).isEqualTo(204);
        assertThat(names(request("/api/home/cookable", markoToken))).isEmpty();
    }

    @Test void popularUsesPreviousCalendarMonthWithInclusiveStartAndExclusiveEndAcrossYear() throws Exception {
        Recipe best=recipe("Best"), average=recipe("Average"), old=recipe("Old"), current=recipe("Current");
        // December starts at 23:00 UTC in Belgrade; November and January must not count.
        rate(best,marko,5,"2026-11-30T23:00:00Z");
        rate(best,other,3,"2026-12-31T22:59:59Z");
        rate(average,marko,3,"2026-12-15T12:00:00Z");
        rate(old,marko,5,"2026-11-30T22:59:59Z");
        rate(current,marko,5,"2026-12-31T23:00:00Z");
        var response=request("/api/home/popular",null);
        assertThat(names(response)).containsExactly("Best","Average");
        assertThat((String)JsonPath.read(response.body(),"$.ratingMonth")).isEqualTo("2026-12-01");
        assertThat((Double)JsonPath.read(response.body(),"$.recipes[0].averageRating")).isEqualTo(4.0);
        assertThat((Integer)JsonPath.read(response.body(),"$.recipes[0].ratingCount")).isEqualTo(2);
    }
    @Test void popularBreaksEqualAveragesByCountThenNameAndExcludesFutureRecipes() throws Exception {
        Recipe z=recipe("Zulu"), a=recipe("Alpha"), b=recipe("Beta");
        Recipe future=recipe("Future",clock.instant().plusSeconds(1),flour,"1",G);
        for (Recipe r:List.of(z,a,b,future)) rate(r,marko,4,"2026-12-10T00:00:00Z");
        rate(z,other,4,"2026-12-11T00:00:00Z");
        assertThat(names(request("/api/home/popular",null))).containsExactly("Zulu","Alpha","Beta");
    }
    @Test void latestIsPublicNewestFirstAndExcludesFuturePublication() throws Exception {
        recipe("Older"); recipe("Now",clock.instant(),flour,"100",G);
        recipe("Future",clock.instant().plusSeconds(1),flour,"100",G);
        assertThat(names(request("/api/home/latest",null))).containsExactly("Now","Older");
    }
    @Test void privateEndpointsRequireValidAuthentication() throws Exception {
        for (String path:List.of("/api/home/cookable","/api/home/inventory")) {
            assertThat(request(path,null).statusCode()).isEqualTo(401);
            assertThat(request(path,"invalid").statusCode()).isEqualTo(401);
        }
    }
    @Test void cookableAggregatesDuplicateRequirementsAndStockWithCompatibleUnitConversion() throws Exception {
        Recipe enough=new Recipe("Enough","Description",other,10,2,clock.instant());
        enough.addIngredient(flour,new BigDecimal("200"),G);
        enough.addIngredient(flour,new BigDecimal("0.1"),KG);
        enough.addIngredient(milk,new BigDecimal("250"),ML); recipes.save(enough);
        recipe("Not enough",clock.instant(),flour,"301",G);
        recipe("Wrong dimension",clock.instant(),flour,"100",ML);
        recipe("No requirements",clock.instant(),null,"0",G);
        recipe("Invalid amount",clock.instant(),flour,"0",G);
        stock(marko,flour,"0.2",KG,null); stock(marko,flour,"100",G,null); stock(marko,milk,"0.25",L,null);
        String token=login("marko");
        assertThat(names(request("/api/home/cookable",token))).containsExactly("Enough");
        // Requests do not consume stock, and every recipe is considered independently.
        assertThat(names(request("/api/home/cookable",token))).containsExactly("Enough");
    }
    @Test void cookableChecksEachRecipeIndependentlyAndRejectsMissingIngredientsAndFutureRecipes() throws Exception {
        recipe("First option", clock.instant().minusSeconds(2), flour, "100", G);
        recipe("Second option", clock.instant().minusSeconds(1), flour, "100", G);
        recipe("Missing milk", clock.instant(), milk, "1", ML);
        recipe("Future", clock.instant().plusSeconds(1), flour, "100", G);
        stock(marko, flour, "100", G, null);

        assertThat(names(request("/api/home/cookable", login("marko"))))
                .containsExactly("Second option", "First option");
    }

    @Test void cookableUsesOnlyAuthenticatedUsersUnexpiredPositiveStock() throws Exception {
        recipe("Flour recipe");
        stock(other,flour,"9999",G,null);
        stock(marko,flour,"100",G,LocalDate.now(clock).minusDays(1));
        stock(marko,milk,"0",ML,null);
        assertThat(names(request("/api/home/cookable",login("marko")))).isEmpty();
        var empty=request("/api/home/inventory",login("marko"));
        assertThat((List<?>)JsonPath.read(empty.body(),"$")).isEmpty();
        stock(marko,flour,"100",G,LocalDate.now(clock));
        assertThat(names(request("/api/home/cookable?username=other",login("marko")))).containsExactly("Flour recipe");
        assertThat(names(request("/api/home/cookable",login("other")))).containsExactly("Flour recipe");
    }
    @Test void authenticatedUserCannotSelectAnotherUsersInventoryWithQueryParameter() throws Exception {
        recipe("Private ingredients"); stock(other,flour,"100",G,null);
        assertThat(names(request("/api/home/cookable?username=other",login("marko")))).isEmpty();
        assertThat((List<?>)JsonPath.read(request("/api/home/inventory?username=other",login("marko")).body(),"$")).isEmpty();
    }
    @Test void disabledAccountCannotUseExistingToken() throws Exception {
        String token=login("marko"); marko.setEnabled(false); users.save(marko);
        assertThat(request("/api/home/cookable",token).statusCode()).isEqualTo(403);
    }
    @Test void emptyDatabaseReturnsEmptyPages() throws Exception {
        assertThat(names(request("/api/home/latest",null))).isEmpty();
        assertThat(names(request("/api/home/popular",null))).isEmpty();
        assertThat(names(request("/api/home/cookable",login("marko")))).isEmpty();
    }
    @Test void demoSeedCanRunTwiceWithoutDuplicateRecordsOrOverwritingExistingUsers() {
        var demo=new HomeDemoData(users,ingredients,recipes,ratings,inventory,encoder,clock,"demo-password");
        demo.run();
        User existing=users.findByUsername("home_demo_marko").orElseThrow();
        existing.setBio("Keep this profile"); users.save(existing);
        long recipeCount=recipes.count(), ratingCount=ratings.count(), inventoryCount=inventory.count();
        demo.run();
        assertThat(recipes.count()).isEqualTo(recipeCount);
        assertThat(ratings.count()).isEqualTo(ratingCount);
        assertThat(inventory.count()).isEqualTo(inventoryCount);
        assertThat(users.findByUsername("home_demo_marko").orElseThrow().getBio()).isEqualTo("Keep this profile");
    }
}
