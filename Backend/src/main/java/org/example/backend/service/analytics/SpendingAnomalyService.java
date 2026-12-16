package org.example.backend.service.analytics;

import lombok.RequiredArgsConstructor;
import org.example.backend.entity.Transaction;
import org.example.backend.enums.TransactionType;
import org.example.backend.repository.transaction.TransactionRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.text.NumberFormat;
import java.time.LocalDate;
import java.time.YearMonth;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class SpendingAnomalyService {

    private static final BigDecimal MIN_INCREASE = BigDecimal.valueOf(100_000);
    private static final BigDecimal MIN_PERCENT = BigDecimal.valueOf(20);
    private static final Locale VIETNAMESE = Locale.forLanguageTag("vi-VN");

    private final TransactionRepository transactions;

    @Transactional(readOnly = true)
    public Report analyze(String userId, LocalDate through) {
        YearMonth currentMonth = YearMonth.from(through);
        LocalDate firstDay = currentMonth.atDay(1);
        boolean fullMonth = through.equals(currentMonth.atEndOfMonth());

        var current = new HashMap<String, BigDecimal>();
        var names = new HashMap<String, String>();
        var history = new HashMap<String, Map<YearMonth, BigDecimal>>();
        var currentExpenses = new ArrayList<Transaction>();

        for (var tx : transactions.findDashboardTransactionsBetween(
                userId,
                firstDay.minusMonths(3).atStartOfDay(),
                through.plusDays(1).atStartOfDay().minusNanos(1_000))) {
            if (tx.getType() != TransactionType.EXPENSE || tx.getCategory() == null) {
                continue;
            }

            String categoryId = tx.getCategory().getId();
            LocalDate date = tx.getTransactionDate().toLocalDate();
            if (!date.isBefore(firstDay)) {
                current.merge(categoryId, tx.getAmount(), BigDecimal::add);
                names.put(categoryId, tx.getCategory().getName());
                currentExpenses.add(tx);
                continue;
            }

            YearMonth previousMonth = YearMonth.from(date);
            if (fullMonth || (previousMonth.lengthOfMonth() >= through.getDayOfMonth()
                    && date.getDayOfMonth() <= through.getDayOfMonth())) {
                history.computeIfAbsent(categoryId, key -> new HashMap<>())
                        .merge(previousMonth, tx.getAmount(), BigDecimal::add);
            }
        }

        var alerts = new ArrayList<Anomaly>();
        int comparableCategories = 0;
        for (var entry : current.entrySet()) {
            String categoryId = entry.getKey();
            var samples = history.getOrDefault(categoryId, Map.of()).values().stream()
                    .filter(amount -> amount.signum() > 0)
                    .toList();
            if (samples.isEmpty()) {
                continue;
            }

            comparableCategories++;
            BigDecimal count = BigDecimal.valueOf(samples.size());
            BigDecimal historicalTotal = samples.stream().reduce(BigDecimal.ZERO, BigDecimal::add);
            BigDecimal scaledIncrease = entry.getValue().multiply(count).subtract(historicalTotal);

            if (scaledIncrease.compareTo(MIN_INCREASE.multiply(count)) < 0
                    || scaledIncrease.movePointRight(2)
                    .compareTo(historicalTotal.multiply(MIN_PERCENT)) < 0) {
                continue;
            }

            alerts.add(new Anomaly(
                    categoryId,
                    names.get(categoryId),
                    entry.getValue(),
                    historicalTotal.divide(count, 0, RoundingMode.HALF_UP),
                    scaledIncrease.divide(count, 0, RoundingMode.HALF_UP),
                    scaledIncrease.movePointRight(2).divide(historicalTotal, 1, RoundingMode.HALF_UP),
                    samples.size()));
        }

        alerts.sort(Comparator.comparing(Anomaly::increase).reversed()
                .thenComparing(Anomaly::categoryId));

        var largestExpenses = currentExpenses.stream()
                .sorted(Comparator.comparing(Transaction::getAmount).reversed())
                .limit(3)
                .map(tx -> new Expense(
                        tx.getNote() == null || tx.getNote().isBlank()
                                ? tx.getCategory().getName()
                                : tx.getNote(),
                        tx.getAmount(),
                        tx.getTransactionDate().toLocalDate()))
                .toList();

        return new Report(through, comparableCategories, List.copyOf(alerts), largestExpenses);
    }

    public record Report(LocalDate through, int comparableCategories,
                         List<Anomaly> anomalies, List<Expense> largestExpenses) {}

    public record Expense(String description, BigDecimal amount, LocalDate date) {}

    public record Anomaly(String categoryId, String categoryName, BigDecimal current,
                          BigDecimal average, BigDecimal increase, BigDecimal growthPercent,
                          int comparisonMonths) {

        public String summary() {
            var number = NumberFormat.getNumberInstance(VIETNAMESE);
            number.setMaximumFractionDigits(1);
            return "%s đã chi %s ₫, cao hơn %s%% (%s ₫) so với mức %s ₫ cùng kỳ của %d tháng có dữ liệu."
                    .formatted(
                            categoryName, number.format(current), number.format(growthPercent),
                            number.format(increase), number.format(average), comparisonMonths);
        }
    }
}