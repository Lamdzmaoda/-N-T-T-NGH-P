package org.example.backend.dto.response.analytics;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

public record MonthlyReportResponse(List<String> months, Snapshot report) {

    public record Snapshot(String month, BigDecimal income, BigDecimal expense, BigDecimal net,
                           BigDecimal previousIncome, BigDecimal previousExpense, BigDecimal previousNet,
                           CategoryChange largestIncrease, List<Anomaly> anomalies, List<Expense> largestExpenses) {}

    public record CategoryChange(String name, BigDecimal current, BigDecimal previous, BigDecimal increase) {}

    public record Anomaly(String name, BigDecimal current, BigDecimal average, BigDecimal growthPercent,
                          int comparisonMonths) {}

    public record Expense(String description, BigDecimal amount, LocalDate date) {}
}
