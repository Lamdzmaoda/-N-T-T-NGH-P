package org.example.backend.dto.response.analytics;

import lombok.Builder;
import lombok.Value;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

@Value
@Builder
public class ForecastResponse {
    LocalDate start;
    LocalDate end;
    BigDecimal opening;
    BigDecimal dailyLiving;
    int historyDays;
    LivingHistory livingHistory;
    Outflows outflows;
    Totals baseline;
    Totals projected;
    List<Day> days;
    List<Loan> loans;
    List<String> notices;

    public record LivingHistory(LocalDate from, LocalDate through, boolean weighted, int spendingDays,
                                BigDecimal rawDaily, BigDecimal adjustedDaily, BigDecimal cap,
                                List<Spike> spikes) {}
    public record Spike(LocalDate date, BigDecimal amount) {}
    public record Outflows(BigDecimal living, BigDecimal recurring, BigDecimal loans,
                           BigDecimal savings, BigDecimal simulation) {}
    public record Totals(BigDecimal income, BigDecimal expense, BigDecimal closing,
                         BigDecimal dailyAllowance, int limitingDay, BigDecimal spendingPool,
                         LocalDate firstShortfall, BigDecimal maxShortfall) {}
    public record Day(LocalDate date, BigDecimal baseline, BigDecimal balance,
                      BigDecimal living, BigDecimal savings, List<Entry> entries) {}
    public record Entry(String kind, String name, BigDecimal amount) {}
    public record Loan(String id, String name, LocalDate dueDate, BigDecimal remaining, boolean credit) {}
}
