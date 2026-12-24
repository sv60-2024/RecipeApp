package com.recipeapp.backend.repository;

import com.recipeapp.backend.domain.ContentReport;
import jakarta.persistence.LockModeType;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;

public interface ContentReportRepository extends JpaRepository<ContentReport, Long> {

    @EntityGraph(attributePaths = "reporter")
    List<ContentReport> findByReporter_UsernameOrderByCreatedAtDescIdDesc(String username);

    @EntityGraph(attributePaths = "reporter")
    List<ContentReport> findAllByOrderByCreatedAtDescIdDesc();

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    Optional<ContentReport> findByIdAndReporter_Username(Long id, String username);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    Optional<ContentReport> findByIdIs(Long id);
}
