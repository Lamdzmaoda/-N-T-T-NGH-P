package org.example.backend.repository.receivable;

import jakarta.persistence.LockModeType;
import org.example.backend.entity.receivable.DebtReceivable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface DebtReceivableRepository extends JpaRepository<DebtReceivable, String> {
    List<DebtReceivable> findByUserIdAndIsActiveTrueAndDueDateGreaterThanEqualAndDueDateLessThan(
            String userId, java.time.LocalDate start, java.time.LocalDate end);

    List<DebtReceivable> findByUserIdAndIsActiveTrueOrderByCreatedAtDesc(String userId);

    Optional<DebtReceivable> findByIdAndUserIdAndIsActiveTrue(String id, String userId);

    boolean existsByUserIdAndNameIgnoreCaseAndIsActiveTrue(String userId, String name);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT r FROM DebtReceivable r WHERE r.id = :id AND r.user.id = :userId AND (r.isActive = true)")
    Optional<DebtReceivable> findByIdAndUserIdForUpdate(@Param("id") String id, @Param("userId") String userId);
}
