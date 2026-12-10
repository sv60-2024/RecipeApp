package com.recipeapp.backend.repository;

import com.recipeapp.backend.domain.*;
import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface InventoryRepository extends JpaRepository<InventoryEntry, Long> {
    @EntityGraph(attributePaths = "ingredient")
    @Query("""
        select e from InventoryEntry e where e.user.username = :username
        and e.quantity > 0 and e.unit is not null and (e.expiresOn is null or e.expiresOn >= :today)
        order by e.id
        """)
    List<InventoryEntry> findAvailable(@Param("username") String username, @Param("today") LocalDate today);
    boolean existsByUserAndIngredient(User user, Ingredient ingredient);

    @EntityGraph(attributePaths = {"ingredient", "ingredient.category"})
    List<InventoryEntry> findByUserOrderByIdAsc(User user);

    Optional<InventoryEntry> findByIdAndUser(Long id, User user);
}
