package org.example.backend.service.analytics;

import lombok.RequiredArgsConstructor;
import org.example.backend.dto.response.analytics.MonthlyReportResponse;
import org.example.backend.dto.response.analytics.MonthlyReportResponse.*;
import org.example.backend.entity.Transaction;
import org.example.backend.entity.analytics.MonthlyReport;
import org.example.backend.enums.NotificationType;
import org.example.backend.enums.TransactionType;
import org.example.backend.repository.analytics.MonthlyReportRepository;
import org.example.backend.repository.auth.UserRepository;
import org.example.backend.repository.transaction.TransactionRepository;
import org.example.backend.service.auth.AuthenticationService;
import org.example.backend.service.notification.NotificationPushService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.databind.ObjectMapper;

import java.math.BigDecimal;
import java.text.NumberFormat;
import java.time.YearMonth;
import java.time.format.DateTimeFormatter;
import java.util.*;

import static java.math.BigDecimal.ZERO;

@Service
@RequiredArgsConstructor
public class MonthlyReportService {
    private static final Locale VIETNAMESE = Locale.forLanguageTag("vi-VN");
    private static final DateTimeFormatter MONTH_LABEL = DateTimeFormatter.ofPattern("MM/yyyy");

    private final MonthlyReportRepository reports;
    private final TransactionRepository transactions;
    private final UserRepository users;
    private final AuthenticationService auth;
    private final SpendingAnomalyService anomalyService;
    private final NotificationPushService notifications;
    private final ObjectMapper mapper;

    @Transactional(readOnly = true)
    public MonthlyReportResponse currentUserReport(YearMonth month) {
        String userId = auth.getUserByContext().getId();
        var periods = reports.findPeriods(userId);
        var selected = month != null ? month.toString() : periods.stream().findFirst().orElse(null);
        var snapshot = selected == null ? null : findSaved(userId, YearMonth.parse(selected)).orElse(null);
        return new MonthlyReportResponse(periods, snapshot);
    }

    @Transactional(readOnly = true)
    public Optional<Snapshot> findSaved(String userId, YearMonth month) {
        return reports.findByUserIdAndPeriod(userId, month.toString())
                .map(row -> mapper.readValue(row.getPayload(), Snapshot.class));
    }

    @Transactional
    public void publish(String userId, YearMonth month) {
        var user = users.lockActiveUserForNotification(userId).orElse(null);
        if (user == null || reports.existsByUserIdAndPeriod(userId, month.toString())) return;
        var snapshot = calculate(userId, month);
        if (snapshot == null) return;

        reports.save(new MonthlyReport(userId, month.toString(), mapper.writeValueAsString(snapshot)));
        String label = month.format(MONTH_LABEL);
        String message = "Thu %s, chi %s, chênh lệch thu–chi %s."
                .formatted(money(snapshot.income()), money(snapshot.expense()), money(snapshot.net()));
        if (!snapshot.anomalies().isEmpty()) {
            var anomaly = snapshot.anomalies().getFirst();
            message += " Chi %s tăng %s%% so với cùng kỳ."
                    .formatted(anomaly.name(), NumberFormat.getNumberInstance(VIETNAMESE).format(anomaly.growthPercent()));
        }
        notifications.notifyAfterCommit(user, "Tổng kết tháng " + label, message,
                NotificationType.AI_MONTHLY_REPORT, "/reports?view=monthly&month=" + month,
                "Hãy giải thích bản báo cáo tài chính đã lưu của tôi cho tháng " + label
                        + ". Hãy gọi công cụ tổng kết với đúng kỳ này và ưu tiên số liệu trong bản đã lưu.");
    }

    Snapshot calculate(String userId, YearMonth month) {
        var start = month.atDay(1);
        var rows = transactions.findDashboardTransactionsBetween(userId, start.minusMonths(1).atStartOfDay(),
                month.plusMonths(1).atDay(1).atStartOfDay().minusNanos(1_000));
        var current = new Totals();
        var previous = new Totals();
        for (var row : rows) {
            var totals = row.getTransactionDate().toLocalDate().isBefore(start) ? previous : current;
            totals.add(row);
        }
        if (!current.hasData) return null;

        var largestIncrease = previous.hasData ? current.byCategory.entrySet().stream().map(entry -> {
            var amount = previous.byCategory.getOrDefault(entry.getKey(), ZERO);
            return new CategoryChange(current.names.get(entry.getKey()), entry.getValue(), amount,
                    entry.getValue().subtract(amount));
        }).filter(change -> change.increase().signum() > 0)
                .max(Comparator.comparing(CategoryChange::increase).thenComparing(CategoryChange::name))
                .orElse(null) : null;
        var findings = anomalyService.analyze(userId, month.atEndOfMonth());
        var anomalies = findings.anomalies().stream()
                .map(item -> new Anomaly(item.categoryName(), item.current(), item.average(),
                        item.growthPercent(), item.comparisonMonths()))
                .toList();
        var largest = findings.largestExpenses().stream()
                .map(item -> new Expense(item.description(), item.amount(), item.date()))
                .toList();
        return new Snapshot(month.toString(), current.income, current.expense, current.net(),
                previous.hasData ? previous.income : null, previous.hasData ? previous.expense : null,
                previous.hasData ? previous.net() : null, largestIncrease, anomalies, largest);
    }

    private static String money(BigDecimal amount) {
        return NumberFormat.getIntegerInstance(VIETNAMESE).format(amount) + " ₫";
    }

    private static class Totals {
        private BigDecimal income = ZERO;
        private BigDecimal expense = ZERO;
        private boolean hasData;
        private final Map<String, BigDecimal> byCategory = new HashMap<>();
        private final Map<String, String> names = new HashMap<>();

        void add(Transaction row) {
            if (row.getType() == TransactionType.INCOME) {
                income = income.add(row.getAmount());
                hasData = true;
            } else if (row.getType() == TransactionType.EXPENSE) {
                expense = expense.add(row.getAmount());
                hasData = true;
                if (row.getCategory() != null) {
                    var category = row.getCategory();
                    byCategory.merge(category.getId(), row.getAmount(), BigDecimal::add);
                    names.put(category.getId(), category.getName());
                }
            }
        }

        BigDecimal net() {
            return income.subtract(expense);
        }
    }
}
