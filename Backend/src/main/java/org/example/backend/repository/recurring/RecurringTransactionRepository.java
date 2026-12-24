package org.example.backend.repository.recurring;

import org.example.backend.entity.recurring.RecurringTransaction;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

@Repository
public interface RecurringTransactionRepository extends JpaRepository<RecurringTransaction, String> {

    @Query("""
            select r from RecurringTransaction r join fetch r.wallet w
            left join fetch r.category left join fetch r.destinationWallet d
            where r.user.id = :userId and r.isDeleted = false and r.isActive = true
              and w.isActive = true and (r.destinationWallet is null or d.isActive = true)
              and r.nextRunDate < :end and (r.endDate is null or r.endDate >= :start)
            order by r.id
            """)
    List<RecurringTransaction> findCalendarSchedules(@Param("userId") String userId,
            @Param("start") LocalDate start, @Param("end") LocalDate end);

    List<RecurringTransaction> findByUserIdAndIsDeletedFalseOrderByCreatedAtDesc(String userId);

    Optional<RecurringTransaction> findByIdAndUserIdAndIsDeletedFalse(String id, String userId);

    List<RecurringTransaction> findByUserIdAndIsDeletedTrueOrderByCreatedAtDesc(String userId);

    Optional<RecurringTransaction> findByIdAndUserIdAndIsDeletedTrue(String id, String userId);

    List<RecurringTransaction> findByIsActiveTrueAndIsDeletedFalseAndNextRunDateLessThanEqualOrderByNextRunDateAsc(LocalDate date);

    @Query("SELECT r FROM RecurringTransaction r JOIN FETCH r.user JOIN FETCH r.wallet " +
            "LEFT JOIN FETCH r.destinationWallet " +
            "WHERE (r.isActive = true AND r.isDeleted = false) " +
            "AND r.reminderDaysBefore IS NOT NULL AND r.reminderDaysBefore > 0 " +
            "AND r.nextRunDate > :today AND r.nextRunDate <= :maxDate")
    List<RecurringTransaction> findForUpcomingReminder(@Param("today") LocalDate today,
                                                       @Param("maxDate") LocalDate maxDate);
}
