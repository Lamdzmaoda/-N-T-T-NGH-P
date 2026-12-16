package org.example.backend.repository.analytics;

import org.example.backend.entity.analytics.MonthlyReport;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface MonthlyReportRepository extends JpaRepository<MonthlyReport, String> {
    boolean existsByUserIdAndPeriod(String userId, String period);

    Optional<MonthlyReport> findByUserIdAndPeriod(String userId, String period);

    @Query("""
            SELECT r.period FROM MonthlyReport r
            WHERE r.userId = :userId ORDER BY r.period DESC
            """)
    List<String> findPeriods(@Param("userId") String userId);
}
