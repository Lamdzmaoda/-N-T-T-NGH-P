package org.example.backend.repository.ai;

import jakarta.persistence.LockModeType;
import org.example.backend.entity.ai.AiDailyUsage;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.Optional;

@Repository
public interface AiDailyUsageRepository extends JpaRepository<AiDailyUsage, String> {

    Optional<AiDailyUsage> findByUserIdAndUsageDate(String userId, LocalDate usageDate);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT u FROM AiDailyUsage u WHERE u.userId = :userId AND u.usageDate = :usageDate")
    Optional<AiDailyUsage> findByUserIdAndUsageDateForUpdate(
            @Param("userId") String userId,
            @Param("usageDate") LocalDate usageDate
    );
}