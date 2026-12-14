package org.example.backend.service.analytics;

import org.example.backend.dto.request.analytics.ForecastRequest;
import org.example.backend.dto.response.analytics.ForecastResponse;
import org.example.backend.dto.response.analytics.ForecastResponse.*;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.*;

import static java.math.BigDecimal.ZERO;

final class ForecastCalculator {
    private ForecastCalculator() {}

    static LivingHistory history(LocalDate today, LocalDate first, Map<LocalDate, BigDecimal> spent) {
        LocalDate month = today.withDayOfMonth(1);
        boolean weighted = !first.isAfter(month.minusMonths(3));
        LocalDate from = weighted ? month.minusMonths(3) : first;
        LocalDate until = weighted ? month : today;
        var sample = new TreeMap<LocalDate, BigDecimal>();
        spent.forEach((date, amount) -> {
            if (!date.isBefore(from) && date.isBefore(until) && amount.signum() > 0) sample.put(date, amount);
        });
        var raw = estimate(today, from, sample);
        var values = sample.values().stream().sorted().toList();
        int n = values.size();
        var spikes = new ArrayList<Spike>();
        BigDecimal cap = null;
        // Detect unusually high daily totals using positive days only. Zero days
        // still count in the average. Never rewrite transactions or actual reports.
        if (n >= 5 && ChronoUnit.DAYS.between(from, until) >= 7) {
            var median = values.get((n - 1) / 2).add(values.get(n / 2)).divide(BigDecimal.TWO);
            var q1 = values.get((n - 1) / 4);
            var q3 = values.get(3 * (n - 1) / 4);
            var fence = q3.add(q3.subtract(q1).multiply(new BigDecimal("1.5")));
            cap = median.multiply(BigDecimal.valueOf(3)).max(fence).setScale(0, RoundingMode.CEILING);
            for (var entry : sample.entrySet()) {
                if (entry.getValue().compareTo(cap) > 0) {
                    spikes.add(new Spike(entry.getKey(), entry.getValue()));
                    entry.setValue(cap);
                }
            }
        }
        return new LivingHistory(from, until.minusDays(1), weighted, n, raw,
                spikes.isEmpty() ? raw : estimate(today, from, sample), cap, spikes);
    }

    // Full calendar months use daily rates, so February has the same weight as March.
    static BigDecimal estimate(LocalDate today, LocalDate first, Map<LocalDate, BigDecimal> spent) {
        if (ChronoUnit.DAYS.between(first, today) < 7) return ZERO;
        LocalDate month = today.withDayOfMonth(1);
        if (first.isAfter(month.minusMonths(3))) return dailyRate(first, today, spent).setScale(0, RoundingMode.HALF_UP);
        int[] weights = {5, 3, 2};
        BigDecimal weighted = ZERO;
        for (int i = 0; i < weights.length; i++) {
            weighted = weighted.add(dailyRate(month.minusMonths(i + 1), month.minusMonths(i), spent)
                    .multiply(BigDecimal.valueOf(weights[i])));
        }
        return weighted.divide(BigDecimal.TEN, 0, RoundingMode.HALF_UP);
    }

    private static BigDecimal dailyRate(LocalDate start, LocalDate end, Map<LocalDate, BigDecimal> spent) {
        return start.datesUntil(end).map(date -> spent.getOrDefault(date, ZERO)).reduce(ZERO, BigDecimal::add)
                .divide(BigDecimal.valueOf(ChronoUnit.DAYS.between(start, end)), 8, RoundingMode.HALF_UP);
    }

    static ForecastResponse calculate(LocalDate start, ForecastRequest options, BigDecimal opening,
                                      Map<LocalDate, List<Entry>> events, Map<LocalDate, BigDecimal> savings,
                                      LivingHistory history, List<Loan> loans, List<String> notices) {
        var estimate = options.isSmoothSpikes() ? history.adjustedDaily() : history.rawDaily();
        int historyDays = (int) ChronoUnit.DAYS.between(history.from(), history.through().plusDays(1));
        var normal = new Balance(opening);
        var scenario = new Balance(opening);
        var expense = options.getExpense();
        var days = new ArrayList<Day>();
        BigDecimal living = options.isLivingCosts() ? estimate : ZERO;
        BigDecimal recurring = ZERO, loansPaid = ZERO, saved = ZERO;
        for (int i = 0; i < options.getDays(); i++) {
            LocalDate date = start.plusDays(i);
            var entries = new ArrayList<>(events.getOrDefault(date, List.of()));
            var saving = savings.getOrDefault(date, ZERO);
            saved = saved.add(saving);
            for (var entry : entries) {
                if (entry.amount().signum() >= 0) continue;
                if ("LOAN".equals(entry.kind())) loansPaid = loansPaid.subtract(entry.amount());
                else recurring = recurring.subtract(entry.amount());
            }
            normal.advance(date, i + 1, entries, living, saving, options.getReserve());
            if (expense != null && date.equals(expense.date())) {
                entries.add(new Entry("SIMULATION", expense.name().strip(), expense.amount().negate()));
            }
            scenario.advance(date, i + 1, entries, living, saving, options.getReserve());
            days.add(new Day(date, normal.balance, scenario.balance, living, saving, entries));
        }
        return ForecastResponse.builder().start(start).end(start.plusDays(options.getDays() - 1L))
                .opening(opening).dailyLiving(estimate).historyDays(historyDays).livingHistory(history)
                .outflows(new Outflows(living.multiply(BigDecimal.valueOf(days.size())), recurring,
                        loansPaid, saved, expense == null ? ZERO : expense.amount()))
                .baseline(normal.totals()).projected(scenario.totals()).days(days)
                .loans(loans).notices(notices).build();
    }

    private static final class Balance {
        BigDecimal balance, available, allowance, spendingPool;
        int limitingDay;
        BigDecimal income = ZERO, expense = ZERO, shortage = ZERO;
        LocalDate firstShortfall;

        Balance(BigDecimal opening) {
            balance = available = opening;
        }

        void advance(LocalDate date, int day, List<Entry> entries, BigDecimal living,
                     BigDecimal saving, BigDecimal reserve) {
            for (var entry : entries) {
                BigDecimal amount = entry.amount();
                if (amount.signum() > 0) income = income.add(amount);
                else expense = expense.subtract(amount);
                available = available.add(amount);
                balance = balance.add(amount);
            }
            available = available.subtract(saving);
            // Living costs are what the allowance pays for. Don't deduct them twice.
            BigDecimal pool = available.subtract(reserve);
            BigDecimal cap = pool.max(ZERO)
                    .divide(BigDecimal.valueOf(day), 0, RoundingMode.DOWN);
            if (allowance == null || cap.compareTo(allowance) < 0
                    || (cap.compareTo(allowance) == 0 && pool.compareTo(spendingPool) < 0)) {
                allowance = cap;
                limitingDay = day;
                spendingPool = pool;
            }
            expense = expense.add(living).add(saving);
            balance = balance.subtract(living).subtract(saving);
            if (balance.signum() < 0 && firstShortfall == null) firstShortfall = date;
            shortage = shortage.max(balance.negate());
        }

        Totals totals() {
            return new Totals(income, expense, balance, allowance, limitingDay, spendingPool, firstShortfall, shortage);
        }
    }
}
