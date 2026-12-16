package org.example.backend.service.analytics;

import org.example.backend.dto.request.analytics.ForecastRequest;
import org.example.backend.dto.response.analytics.ForecastResponse.Entry;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.*;

import static java.math.BigDecimal.*;
import static org.junit.jupiter.api.Assertions.*;

class ForecastCalculatorTest {
    private final LocalDate today = LocalDate.of(2026, 12, 13);

    @Test
    void detectsTemporaryShortfallBeforeSalary() {
        var events = Map.of(today.plusDays(2), List.of(new Entry("LOAN", "Debt", valueOf(-600))),
                today.plusDays(4), List.of(new Entry("RECURRING", "Salary", valueOf(1000))));
        var report = ForecastCalculator.calculate(today, ForecastRequest.builder().days(7).build(),
                valueOf(500), events, Map.of(), ForecastCalculator.history(today, today, Map.of()), List.of(), List.of());
        assertEquals(today.plusDays(2), report.getProjected().firstShortfall());
        assertEquals(valueOf(100), report.getProjected().maxShortfall());
        assertEquals(valueOf(900), report.getProjected().closing());
        assertEquals(ZERO, report.getProjected().dailyAllowance());
    }

    @Test
    void reserveOnlyAffectsAllowanceAndLivingIsNotCountedTwice() {
        var request = ForecastRequest.builder().days(7).reserve(valueOf(70))
                .expense(new ForecastRequest.Expense("Demo", today.plusDays(6), valueOf(140))).build();
        var report = ForecastCalculator.calculate(today, request, valueOf(770), Map.of(), Map.of(),
                ForecastCalculator.history(today, today.minusDays(30), Map.of(today.minusDays(1), valueOf(600))),
                List.of(), List.of());
        assertEquals(valueOf(100), report.getBaseline().dailyAllowance());
        assertEquals(valueOf(80), report.getProjected().dailyAllowance());
        assertEquals(valueOf(630), report.getBaseline().closing());
        assertEquals(valueOf(490), report.getProjected().closing());
        assertEquals(1, report.getDays().getLast().entries().size());
    }

    @Test
    void normalizesMonthsAndIgnoresIncompleteCurrentMonth() {
        var first = LocalDate.of(2026, 9, 1);
        var history = Map.of(first, valueOf(300), first.plusMonths(1), valueOf(620),
                first.plusMonths(2), valueOf(900), first.plusMonths(3), valueOf(10000));
        assertEquals(valueOf(23), ForecastCalculator.estimate(today, first, history));
    }

    @Test
    void averagesOverCalendarDaysAndRequiresSevenDays() {
        var first = today.minusDays(7);
        var history = Map.of(first, valueOf(70));
        assertEquals(TEN, ForecastCalculator.estimate(today, first, history));
        assertEquals(ZERO, ForecastCalculator.estimate(today.minusDays(1), first, history));
    }

    @Test
    void capsLaptopDayWithoutChangingOriginalHistoryOrForecastHorizon() {
        var first = today.minusDays(7);
        var history = new TreeMap<LocalDate, BigDecimal>();
        first.datesUntil(today).forEach(date -> history.put(date, valueOf(100_000)));
        history.put(first, valueOf(30_100_000));
        var stats = ForecastCalculator.history(today, first, history);
        assertEquals(valueOf(300_000), stats.cap());
        assertEquals(valueOf(4_385_714), stats.rawDaily());
        assertEquals(valueOf(128_571), stats.adjustedDaily());
        assertEquals(valueOf(30_100_000), history.get(first));
        assertEquals(first, stats.spikes().getFirst().date());
        for (int n : List.of(7, 30, 90)) {
            var request = ForecastRequest.builder().days(n).build();
            var report = ForecastCalculator.calculate(today, request, ZERO, Map.of(), Map.of(), stats, List.of(), List.of());
            assertEquals(stats.adjustedDaily(), report.getDailyLiving());
            request.setSmoothSpikes(false);
            assertEquals(stats.rawDaily(), ForecastCalculator.calculate(today, request, ZERO, Map.of(), Map.of(),
                    stats, List.of(), List.of()).getDailyLiving());
        }
    }

    @Test
    void reportsActualWeightedWindowAndLeavesSparseHistoryAlone() {
        var first = LocalDate.of(2026, 9, 1);
        var stats = ForecastCalculator.history(today, first,
                Map.of(first, TEN, today.minusDays(1), valueOf(999999)));
        assertEquals(LocalDate.of(2026, 11, 30), stats.through());
        assertEquals(1, stats.spendingDays());
        assertTrue(stats.spikes().isEmpty());
        assertEquals(stats.rawDaily(), stats.adjustedDaily());
    }

    @Test
    void reconcilesAllOutflowsAndUsesTightestDayBeforeSalary() {
        var first = today.minusDays(7);
        var stats = ForecastCalculator.history(today, first, Map.of(first, valueOf(70)));
        var request = ForecastRequest.builder().days(7).reserve(valueOf(100))
                .expense(new ForecastRequest.Expense("Demo", today, valueOf(50))).build();
        var events = Map.of(today.plusDays(1), List.of(new Entry("LOAN","Debt",valueOf(-300)),
                new Entry("RECURRING","Bill",valueOf(-100))),
                today.plusDays(2), List.of(new Entry("RECURRING","Salary",valueOf(4000))));
        var report = ForecastCalculator.calculate(today, request, valueOf(1000), events, Map.of(today,TEN),
                stats, List.of(), List.of());
        var row = report.getOutflows();
        assertEquals(valueOf(530), report.getProjected().expense());
        assertEquals(report.getProjected().expense(), row.living().add(row.recurring())
                .add(row.loans()).add(row.savings()).add(row.simulation()));
        assertEquals(2, report.getProjected().limitingDay());
        assertEquals(valueOf(440), report.getProjected().spendingPool());
        assertEquals(valueOf(220), report.getProjected().dailyAllowance());
    }
}
