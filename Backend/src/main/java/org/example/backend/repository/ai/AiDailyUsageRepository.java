package org.example.backend.repository.ai;

import jakarta.persistence.LockModeType;
import org.example.backend.entity.ai.AiDailyUsage;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.Optional;

@Repository
public interface AiDailyUsageRepository extends JpaRepository<AiDailyUsage, String> {

    Optional<AiDailyUsage> findByUserIdAndUsageDate(String userId, LocalDate usageDate);

    @Modifying
    @Query(value = """
            INSERT INTO ai_daily_usage (id, user_id, usage_date, chat_count, scan_count, token_count, updated_at)
            VALUES (:id, :userId, :usageDate, 0, 0, 0, CURRENT_TIMESTAMP)
            ON DUPLICATE KEY UPDATE id = id
            """, nativeQuery = true)
    void ensureDailyUsage(String id, String userId, LocalDate usageDate);

    @Modifying
    @Query("""
            UPDATE AiDailyUsage u SET u.tokenCount = u.tokenCount + :tokens, u.updatedAt = CURRENT_TIMESTAMP
            WHERE u.userId = :userId AND u.usageDate = :usageDate
            """)
    void addTokens(String userId, LocalDate usageDate, long tokens);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT u FROM AiDailyUsage u WHERE u.userId = :userId AND u.usageDate = :usageDate")
    Optional<AiDailyUsage> findByUserIdAndUsageDateForUpdate(
            @Param("userId") String userId,
            @Param("usageDate") LocalDate usageDate
    );
}
