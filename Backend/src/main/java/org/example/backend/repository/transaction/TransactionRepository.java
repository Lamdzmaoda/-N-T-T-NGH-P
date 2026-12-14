package org.example.backend.repository.transaction;

import jakarta.persistence.LockModeType;
import org.example.backend.entity.Transaction;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
@Repository
public interface TransactionRepository extends JpaRepository<Transaction, String> {
    interface CalendarTotal {
        java.time.LocalDate getBookingDate();
        org.example.backend.enums.TransactionType getKind();
        java.math.BigDecimal getAmount();
        long getBookings();
    }

    interface BookedRun {
        String getScheduleId();
        LocalDateTime getRunAt();
    }

    @Query("""
            select cast(t.transactionDate as LocalDate) as bookingDate, t.type as kind,
                   sum(t.amount) as amount, count(t.id) as bookings
            from Transaction t
            where t.user.id = :userId and (t.isDeleted is null or t.isDeleted = false)
              and t.transactionDate >= :start and t.transactionDate < :end
            group by cast(t.transactionDate as LocalDate), t.type
            """)
    List<CalendarTotal> calendarTotals(@Param("userId") String userId,
                                       @Param("start") LocalDateTime start, @Param("end") LocalDateTime end);

    @Query("""
            select t.recurring.id as scheduleId, t.transactionDate as runAt
            from Transaction t
            where t.user.id = :userId and (t.isDeleted is null or t.isDeleted = false)
              and t.recurring is not null and t.transactionDate >= :start and t.transactionDate < :end
            """)
    List<BookedRun> calendarRuns(@Param("userId") String userId,
                                 @Param("start") LocalDateTime start, @Param("end") LocalDateTime end);

    interface DailyOutflow {
        java.time.LocalDate getDayOfSpend();
        java.math.BigDecimal getTotal();
    }

    @Query("""
            select min(t.transactionDate) from Transaction t
            where t.user.id = :userId and t.isDeleted = false and t.wallet.id in :walletIds
              and t.type = org.example.backend.enums.TransactionType.EXPENSE and t.recurring is null
              and (t.note is null or (t.note not like '[Trả lãi] %' and t.note not like 'Trả lãi vay: %'))
            """)
    LocalDateTime firstLivingExpense(@Param("userId") String userId,
                                    @Param("walletIds") java.util.Set<String> walletIds);

    @Query("""
            select cast(t.transactionDate as LocalDate) as dayOfSpend, sum(t.amount) as total
            from Transaction t join t.wallet w
            where t.user.id = :userId and t.isDeleted = false
              and t.transactionDate >= :start and t.transactionDate < :end
              and t.type = org.example.backend.enums.TransactionType.EXPENSE
              and t.recurring is null and w.id in :walletIds
              and (t.note is null or (t.note not like '[Trả lãi] %' and t.note not like 'Trả lãi vay: %'))
            group by cast(t.transactionDate as LocalDate)
            """)
    List<DailyOutflow> dailyOutflows(@Param("userId") String userId,
                                    @Param("walletIds") java.util.Set<String> walletIds,
                                    @Param("start") LocalDateTime start, @Param("end") LocalDateTime end);

    Optional<Transaction> findByIdAndUserIdAndIsDeletedFalse(String id, String userId);
    // Phân trang danh sách giao dịch của user
    Page<Transaction>  findByUserIdAndIsDeletedFalseOrderByTransactionDateDesc(String userId, Pageable pageable);
    // Lấy top 5 giao dịch mới nhất (phục vụ RecentTransactions trên Dashboard)
    List<Transaction> findTop5ByUserIdAndIsDeletedIsFalseOrderByTransactionDateDesc(String userId);
    // Lấy giao dịch theo khoảng ngày (phục vụ biểu đồ CashFlow, ExpenseStructure và thống kê tháng)
    List<Transaction> findByUserIdAndIsDeletedIsFalseAndTransactionDateBetweenOrderByTransactionDateDesc(
            String userId, LocalDateTime startDate, LocalDateTime endDate
    );
    // Lấy lịch sử giao dịch của 1 ví cụ thể
    Page<Transaction> findByUserIdAndIsDeletedIsFalseAndWalletIdOrderByTransactionDateDesc(
            String userId, String walletId, Pageable pageable
    );
    boolean existsByCategoryId(String categoryId);
    List<Transaction> findByUserIdAndIsDeletedTrueOrderByDeletedAtDesc(String  userId);
    // Lấy giao dịch phục vụ Dashboard/Analytics: chỉ lấy từ các ví đang hoạt động và có bật includeInTotal = true
    @Query("""
        SELECT t FROM Transaction t
        WHERE t.user.id = :userId
          AND (t.isDeleted IS NULL OR t.isDeleted = false)
          AND (t.wallet.isActive IS NULL OR t.wallet.isActive = true)
          AND (t.wallet.includeInTotal = true OR (t.wallet.type = org.example.backend.enums.WalletType.CREDIT AND t.type = org.example.backend.enums.TransactionType.EXPENSE))
          AND t.transactionDate BETWEEN :startDate AND :endDate
        ORDER BY t.transactionDate DESC
    """)
    List<Transaction> findDashboardTransactionsBetween(
            @Param("userId") String userId,
            @Param("startDate") LocalDateTime startDate,
            @Param("endDate") LocalDateTime endDate
    );
    // Truy vấn lọc giao dịch đa tiêu chí tuân thủ Rule 3 (isDeleted = false, ngoặc đơn bao bọc)
    @Query("""
        SELECT t FROM Transaction t
        WHERE t.user.id = :userId
          AND (t.isDeleted IS NULL OR t.isDeleted = false)
          AND (:walletId IS NULL OR :walletId = '' OR t.wallet.id = :walletId OR t.destinationWallet.id = :walletId)
          AND (:categoryId IS NULL OR :categoryId = '' OR t.category.id = :categoryId)
          AND (:recurringId IS NULL OR :recurringId = '' OR t.recurring.id = :recurringId)
          AND (:type IS NULL OR t.type = :type)
          AND (:startDate IS NULL OR t.transactionDate >= :startDate)
          AND (:endDate IS NULL OR t.transactionDate < :endDate)
          AND (:minAmount IS NULL OR t.amount >= :minAmount)
          AND (:maxAmount IS NULL OR t.amount <= :maxAmount)
          AND (:keyword IS NULL OR :keyword = '' OR LOWER(t.note) LIKE LOWER(CONCAT('%', :keyword, '%')))
        ORDER BY t.transactionDate DESC, t.id DESC
    """)
    Page<Transaction> findTransactionsWithFilters(
            @Param("userId") String userId,
            @Param("walletId") String walletId,
            @Param("categoryId") String categoryId,
            @Param("recurringId") String recurringId,
            @Param("type") org.example.backend.enums.TransactionType type,
            @Param("startDate") LocalDateTime startDate,
            @Param("endDate") LocalDateTime endDate,
            @Param("minAmount") java.math.BigDecimal minAmount,
            @Param("maxAmount") java.math.BigDecimal maxAmount,
            @Param("keyword") String keyword,
            Pageable pageable
    );
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    Optional<Transaction> findLockedByIdAndUserIdAndIsDeletedFalse(String id, String userId);

    @Query("""
            SELECT DISTINCT t.user.id FROM Transaction t
            WHERE t.type = org.example.backend.enums.TransactionType.EXPENSE
              AND t.category IS NOT NULL
              AND (t.isDeleted IS NULL OR t.isDeleted = false)
              AND (t.user.isActive IS NULL OR t.user.isActive = true)
              AND (t.wallet.isActive IS NULL OR t.wallet.isActive = true)
              AND (t.wallet.includeInTotal = true
                   OR t.wallet.type = org.example.backend.enums.WalletType.CREDIT)
              AND t.transactionDate >= :from
              AND t.transactionDate < :until
            """)
    List<String> findUsersWithExpensesForAnomalyCheck(
            @Param("from") LocalDateTime from,
            @Param("until") LocalDateTime until);

    @Query("""
            SELECT DISTINCT t.user.id FROM Transaction t
            WHERE t.type IN (org.example.backend.enums.TransactionType.EXPENSE, org.example.backend.enums.TransactionType.INCOME)
              AND (t.isDeleted IS NULL OR t.isDeleted = false)
              AND (t.user.isActive IS NULL OR t.user.isActive = true)
              AND (t.wallet.isActive IS NULL OR t.wallet.isActive = true)
              AND (t.wallet.includeInTotal = true OR (t.wallet.type = org.example.backend.enums.WalletType.CREDIT
                   AND t.type = org.example.backend.enums.TransactionType.EXPENSE))
              AND t.transactionDate >= :from
              AND t.transactionDate < :until
              AND NOT EXISTS (SELECT r.id FROM MonthlyReport r WHERE r.userId = t.user.id AND r.period = :period)
            """)
    List<String> findUsersAwaitingMonthlyReport(
            @Param("from") LocalDateTime from,
            @Param("until") LocalDateTime until,
            @Param("period") String period);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    Optional<Transaction> findLockedByIdAndUserIdAndIsDeletedTrue(String id, String userId);
    // Kiểm tra một kỳ của lịch đã được sinh giao dịch chưa (chống trùng khi chạy lại / nhiều instance)
    boolean existsByRecurringIdAndTransactionDate(String recurringId, LocalDateTime transactionDate);


    @Query("SELECT COUNT(t) FROM Transaction t WHERE (t.isDeleted IS NULL OR t.isDeleted = false)")
    long countActiveTransactions();

    @Query("""
        SELECT COUNT(t) FROM Transaction t
        WHERE (t.isDeleted IS NULL OR t.isDeleted = false)
          AND t.transactionDate >= :start AND t.transactionDate < :end
        """)
    long countTransactionsBetween(@Param("start") LocalDateTime start, @Param("end") LocalDateTime end);

    interface TypeTotal {
        org.example.backend.enums.TransactionType getKind();
        java.math.BigDecimal getAmount();
        Long getBookings();
    }

    @Query("""
        SELECT t.type AS kind, SUM(t.amount) AS amount, COUNT(t.id) AS bookings
        FROM Transaction t
        WHERE (t.isDeleted IS NULL OR t.isDeleted = false)
          AND t.transactionDate >= :start AND t.transactionDate < :end
        GROUP BY t.type
        """)
    List<TypeTotal> totalsByTypeBetween(@Param("start") LocalDateTime start,
                                        @Param("end") LocalDateTime end);

    interface MonthlyTypeTotal {
        Integer getYearValue();
        Integer getMonthValue();
        org.example.backend.enums.TransactionType getKind();
        java.math.BigDecimal getAmount();
        Long getBookings();
    }

    @Query("""
        SELECT YEAR(t.transactionDate) AS yearValue, MONTH(t.transactionDate) AS monthValue,
               t.type AS kind, SUM(t.amount) AS amount, COUNT(t.id) AS bookings
        FROM Transaction t
        WHERE (t.isDeleted IS NULL OR t.isDeleted = false)
          AND t.transactionDate >= :start
        GROUP BY YEAR(t.transactionDate), MONTH(t.transactionDate), t.type
        ORDER BY YEAR(t.transactionDate), MONTH(t.transactionDate)
        """)
    List<MonthlyTypeTotal> monthlyTotalsByType(@Param("start") LocalDateTime start);

    interface TopCategoryTotal {
        String getCategoryId();
        String getCategoryName();
        org.example.backend.enums.CategoryType getCategoryType();
        java.math.BigDecimal getAmount();
        Long getBookings();
    }

    @Query("""
        SELECT t.category.id AS categoryId, t.category.name AS categoryName,
               t.category.type AS categoryType, SUM(t.amount) AS amount, COUNT(t.id) AS bookings
        FROM Transaction t
        WHERE (t.isDeleted IS NULL OR t.isDeleted = false)
          AND t.category IS NOT NULL
          AND t.type = org.example.backend.enums.TransactionType.EXPENSE
          AND t.transactionDate >= :start AND t.transactionDate < :end
        GROUP BY t.category.id, t.category.name, t.category.type
        ORDER BY SUM(t.amount) DESC
        """)
    List<TopCategoryTotal> topExpenseCategories(@Param("start") LocalDateTime start,
                                                @Param("end") LocalDateTime end,
                                                Pageable pageable);
}
