package org.example.backend.repository.debt;

import jakarta.persistence.LockModeType;
import org.example.backend.entity.debt.DebtLoan;
import org.example.backend.enums.DebtLoanType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

@Repository
public interface DebtLoanRepository extends JpaRepository<DebtLoan, String> {
    List<DebtLoan> findByUserIdAndIsActiveTrueAndDueDateGreaterThanEqualAndDueDateLessThan(
            String userId, LocalDate start, LocalDate end);

    List<DebtLoan> findByUserIdAndIsActiveTrueOrderByCreatedAtDesc(String userId);

    Optional<DebtLoan> findByIdAndUserIdAndIsActiveTrue(String id, String userId);

    Optional<DebtLoan> findByWalletIdAndIsActiveTrue(String walletId);

    boolean existsByWalletIdAndIsActiveTrue(String walletId);

    boolean existsByUserIdAndNameIgnoreCaseAndIsActiveTrue(String userId, String name);
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    Optional<DebtLoan> findLockedByWalletIdAndTypeAndIsActiveTrue(
            String walletId, DebtLoanType type);
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT d FROM DebtLoan d WHERE d.id = :id AND d.user.id = :userId AND (d.isActive = true)")
    Optional<DebtLoan> findByIdAndUserIdForUpdate(@Param("id") String id, @Param("userId") String userId);
    @Query("SELECT d FROM DebtLoan d JOIN FETCH d.user " +
            "WHERE (d.isActive = true) AND d.dueDate IS NOT NULL " +
            "AND d.dueDate BETWEEN :from AND :to")
    List<DebtLoan> findDueForReminder(@Param("from") LocalDate from, @Param("to") LocalDate to);
}
