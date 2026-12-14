package org.example.backend.service.admin;

import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import lombok.experimental.NonFinal;
import lombok.extern.slf4j.Slf4j;
import org.example.backend.dto.response.admin.*;
import org.example.backend.enums.TransactionType;
import org.example.backend.repository.auth.UserRepository;
import org.example.backend.repository.categories.CategoryRepository;
import org.example.backend.repository.group.ExpenseGroupRepository;
import org.example.backend.repository.transaction.TransactionRepository;
import org.example.backend.repository.wallet.WalletRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;

import javax.sql.DataSource;
import java.lang.management.ManagementFactory;
import java.math.BigDecimal;
import java.sql.Connection;
import java.sql.SQLException;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.YearMonth;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Slf4j
@Service
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class AdminDashboardService {

    static final DateTimeFormatter MONTH_LABEL = DateTimeFormatter.ofPattern("MM/yyyy");

    UserRepository userRepository;
    WalletRepository walletRepository;
    CategoryRepository categoryRepository;
    ExpenseGroupRepository expenseGroupRepository;
    TransactionRepository transactionRepository;
    DataSource dataSource;

    @NonFinal
    @Value("${app.display-name:FinFlow}")
    String applicationName;

    @NonFinal
    @Value("${spring.profiles.active:default}")
    String activeProfile;

    public AdminDashboardSummaryResponse summary() {
        LocalDateTime monthStart = LocalDate.now().withDayOfMonth(1).atStartOfDay();
        LocalDateTime nextMonthStart = monthStart.plusMonths(1);

        BigDecimal income = BigDecimal.ZERO;
        BigDecimal expense = BigDecimal.ZERO;
        for (TransactionRepository.TypeTotal row :
                transactionRepository.totalsByTypeBetween(monthStart, nextMonthStart)) {
            BigDecimal amount = row.getAmount() == null ? BigDecimal.ZERO : row.getAmount();
            if (row.getKind() == TransactionType.INCOME) {
                income = amount;
            } else if (row.getKind() == TransactionType.EXPENSE) {
                expense = amount;
            }
        }

        BigDecimal walletBalance = walletRepository.sumActiveIncludedBalance();

        return AdminDashboardSummaryResponse.builder()
                .totalUsers(userRepository.count())
                .activeUsers(userRepository.countActiveUsers())
                .lockedUsers(userRepository.countLockedUsers())
                .unverifiedUsers(userRepository.countUnverifiedUsers())
                .newUsersThisMonth(userRepository.countUsersCreatedBetween(monthStart, nextMonthStart))
                .totalWallets(walletRepository.count())
                .activeWallets(walletRepository.countActiveWallets())
                .totalWalletBalance(walletBalance == null ? BigDecimal.ZERO : walletBalance)
                .totalTransactions(transactionRepository.countActiveTransactions())
                .transactionsThisMonth(transactionRepository.countTransactionsBetween(monthStart, nextMonthStart))
                .incomeThisMonth(income)
                .expenseThisMonth(expense)
                .defaultCategories(categoryRepository.countDefaultCategories())
                .activeDefaultCategories(categoryRepository.countActiveDefaultCategories())
                .totalGroups(expenseGroupRepository.countByIsDeletedFalse())
                .generatedAt(LocalDateTime.now())
                .build();
    }

    public List<AdminRegistrationPointResponse> registrationPoints(int months) {
        int safeMonths = normalizeMonths(months);
        YearMonth firstMonth = YearMonth.now().minusMonths(safeMonths - 1L);

        Map<YearMonth, Long> totals = new HashMap<>();
        for (UserRepository.MonthlyRegistration row :
                userRepository.countRegistrationsByMonth(firstMonth.atDay(1).atStartOfDay())) {
            totals.put(
                    YearMonth.of(row.getYearValue(), row.getMonthValue()),
                    row.getTotal() == null ? 0L : row.getTotal()
            );
        }

        List<AdminRegistrationPointResponse> points = new ArrayList<>(safeMonths);
        for (YearMonth month : buildMonths(firstMonth, safeMonths)) {
            points.add(AdminRegistrationPointResponse.builder()
                    .year(month.getYear())
                    .month(month.getMonthValue())
                    .period(month.format(MONTH_LABEL))
                    .total(totals.getOrDefault(month, 0L))
                    .build());
        }
        return points;
    }

    public List<AdminTransactionPointResponse> transactionPoints(int months) {
        int safeMonths = normalizeMonths(months);
        YearMonth firstMonth = YearMonth.now().minusMonths(safeMonths - 1L);

        Map<YearMonth, BigDecimal> incomes = new HashMap<>();
        Map<YearMonth, BigDecimal> expenses = new HashMap<>();
        Map<YearMonth, Long> counts = new HashMap<>();

        for (TransactionRepository.MonthlyTypeTotal row :
                transactionRepository.monthlyTotalsByType(firstMonth.atDay(1).atStartOfDay())) {
            YearMonth month = YearMonth.of(row.getYearValue(), row.getMonthValue());
            BigDecimal amount = row.getAmount() == null ? BigDecimal.ZERO : row.getAmount();

            if (row.getKind() == TransactionType.INCOME) {
                incomes.merge(month, amount, BigDecimal::add);
            } else if (row.getKind() == TransactionType.EXPENSE) {
                expenses.merge(month, amount, BigDecimal::add);
            }

            counts.merge(month, row.getBookings() == null ? 0L : row.getBookings(), Long::sum);
        }

        List<AdminTransactionPointResponse> points = new ArrayList<>(safeMonths);
        for (YearMonth month : buildMonths(firstMonth, safeMonths)) {
            BigDecimal income = incomes.getOrDefault(month, BigDecimal.ZERO);
            BigDecimal expense = expenses.getOrDefault(month, BigDecimal.ZERO);

            points.add(AdminTransactionPointResponse.builder()
                    .year(month.getYear())
                    .month(month.getMonthValue())
                    .period(month.format(MONTH_LABEL))
                    .income(income)
                    .expense(expense)
                    .transactionCount(counts.getOrDefault(month, 0L))
                    .netAmount(income.subtract(expense))
                    .build());
        }
        return points;
    }

    public List<AdminTopCategoryResponse> topCategories(int days, int limit) {
        int safeDays = Math.min(Math.max(days, 1), 365);
        int safeLimit = Math.min(Math.max(limit, 1), 20);

        LocalDateTime until = LocalDateTime.now();
        LocalDateTime from = until.minusDays(safeDays);

        return transactionRepository
                .topExpenseCategories(from, until, PageRequest.of(0, safeLimit))
                .stream()
                .map(row -> AdminTopCategoryResponse.builder()
                        .categoryId(row.getCategoryId())
                        .categoryName(row.getCategoryName())
                        .categoryType(row.getCategoryType() == null ? null : row.getCategoryType().name())
                        .amount(row.getAmount() == null ? BigDecimal.ZERO : row.getAmount())
                        .transactionCount(row.getBookings() == null ? 0L : row.getBookings())
                        .build())
                .toList();
    }

    public AdminSystemHealthResponse systemHealth() {
        Runtime runtime = Runtime.getRuntime();
        long heapUsed = runtime.totalMemory() - runtime.freeMemory();
        long heapMax = runtime.maxMemory();
        double heapUsedMb = round2(heapUsed / (1024.0 * 1024.0));
        double heapMaxMb = round2(heapMax / (1024.0 * 1024.0));
        double heapUsagePercent = heapMax > 0 ? round2(heapUsed * 100.0 / heapMax) : 0;

        boolean databaseUp = false;
        long databaseLatencyMs = -1;
        try (Connection connection = dataSource.getConnection()) {
            long startedAt = System.nanoTime();
            databaseUp = connection.isValid(2);
            databaseLatencyMs = (System.nanoTime() - startedAt) / 1_000_000;
        } catch (SQLException exception) {
            log.warn("Không kiểm tra được kết nối cơ sở dữ liệu: {}", exception.getMessage());
        }

        String status = !databaseUp ? "DOWN" : (heapUsagePercent >= 90 ? "WARNING" : "UP");

        return AdminSystemHealthResponse.builder()
                .status(status)
                .databaseUp(databaseUp)
                .databaseLatencyMs(databaseLatencyMs)
                .heapUsedMb(heapUsedMb)
                .heapMaxMb(heapMaxMb)
                .heapUsagePercent(heapUsagePercent)
                .availableProcessors(runtime.availableProcessors())
                .uptimeSeconds(ManagementFactory.getRuntimeMXBean().getUptime() / 1000)
                .applicationName(applicationName)
                .activeProfile(activeProfile)
                .javaVersion(System.getProperty("java.version"))
                .serverTime(LocalDateTime.now())
                .build();
    }

    private List<YearMonth> buildMonths(YearMonth firstMonth, int months) {
        List<YearMonth> result = new ArrayList<>(months);
        for (int index = 0; index < months; index++) {
            result.add(firstMonth.plusMonths(index));
        }
        return result;
    }

    private int normalizeMonths(int months) {
        return Math.min(Math.max(months, 1), 24);
    }

    private double round2(double value) {
        return Math.round(value * 100.0) / 100.0;
    }
}