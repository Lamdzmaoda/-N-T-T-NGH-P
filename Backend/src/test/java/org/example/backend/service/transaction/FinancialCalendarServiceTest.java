package org.example.backend.service.transaction;

import org.example.backend.dto.response.transcation.FinancialCalendarResponse.*;
import org.example.backend.entity.SavingGoal;
import org.example.backend.entity.Wallet;
import org.example.backend.entity.debt.DebtLoan;
import org.example.backend.entity.receivable.DebtReceivable;
import org.example.backend.entity.recurring.RecurringTransaction;
import org.example.backend.enums.*;
import org.example.backend.exception.AppException;
import org.example.backend.repository.debt.DebtLoanRepository;
import org.example.backend.repository.receivable.DebtReceivableRepository;
import org.example.backend.repository.recurring.RecurringTransactionRepository;
import org.example.backend.repository.saving.SavingGoalRepository;
import org.example.backend.repository.transaction.TransactionRepository;
import org.junit.jupiter.api.Test;

import java.time.LocalDate;
import java.time.YearMonth;
import java.util.List;

import static java.math.BigDecimal.*;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class FinancialCalendarServiceTest {
    private final TransactionRepository transactions = mock(TransactionRepository.class);
    private final RecurringTransactionRepository schedules = mock(RecurringTransactionRepository.class);
    private final DebtLoanRepository loans = mock(DebtLoanRepository.class);
    private final DebtReceivableRepository receivables = mock(DebtReceivableRepository.class);
    private final SavingGoalRepository goals = mock(SavingGoalRepository.class);
    private final FinancialCalendarService service = new FinancialCalendarService(null, transactions, schedules, loans, receivables, goals);
    private final LocalDate start = LocalDate.of(2028, 2, 1);
    private final LocalDate end = start.plusMonths(1);
    private final LocalDate today = start.plusDays(9);
    private final Wallet wallet = Wallet.builder().name("Cash").balance(TEN).build();

    private List<Day> days() {
        return service.build("u", YearMonth.from(start), today).getDays();
    }

    private RecurringTransaction schedule(LocalDate next, RecurringFrequency frequency) {
        return RecurringTransaction.builder().id("bill").frequency(frequency).amount(TEN)
                .note("Bill").wallet(wallet).nextRunDate(next).type(TransactionType.EXPENSE).build();
    }

    @Test
    void monthEndMatchesSchedulerAndDoesNotMoveOriginalDate() {
        var item = schedule(start.minusDays(1), RecurringFrequency.MONTHLY);
        when(schedules.findCalendarSchedules("u", start, end)).thenReturn(List.of(item));
        var result = days();
        assertEquals(29, result.size());
        assertEquals(Status.UPCOMING, result.getLast().events().getFirst().status());
        assertEquals(start.minusDays(1), item.getNextRunDate());
        assertEquals(ZERO, result.getLast().expense());
    }

    @Test
    void bookedRunIsOnlyShownAsActualAndEndDateIsInclusive() {
        var item = schedule(start.minusWeeks(2), RecurringFrequency.WEEKLY);
        item.setEndDate(start.plusWeeks(1));
        var run = mock(TransactionRepository.BookedRun.class);
        when(run.getScheduleId()).thenReturn("bill");
        when(run.getRunAt()).thenReturn(start.atTime(8, 0));
        when(transactions.calendarRuns("u", start.atStartOfDay(), end.atStartOfDay())).thenReturn(List.of(run));
        when(schedules.findCalendarSchedules("u", start, end)).thenReturn(List.of(item));
        var result = days();
        assertTrue(result.getFirst().events().isEmpty());
        assertEquals(1, result.stream().mapToInt(day -> day.events().size()).sum());
        assertEquals(Status.OVERDUE, result.get(7).events().getFirst().status());
    }

    @Test
    void deadlinesDoNotChangePostedAmounts() {
        var loan = DebtLoan.builder().id("loan").dueDate(today.minusDays(1)).remainingAmount(TEN).build();
        var paid = DebtLoan.builder().id("paid").dueDate(today).status(DebtLoanStatus.PAID).remainingAmount(ZERO).build();
        when(loans.findByUserIdAndIsActiveTrueOrderByCreatedAtDesc("u"))
                .thenReturn(List.of(loan, paid));
        var item = DebtReceivable.builder().id("due").dueDate(today).remainingAmount(TEN).build();
        when(receivables.findByUserIdAndIsActiveTrueAndDueDateGreaterThanEqualAndDueDateLessThan("u", start, end))
                .thenReturn(List.of(item));
        when(goals.findCalendarGoals("u", start, end)).thenReturn(List.of(SavingGoal.builder()
                .wallet(wallet).targetDate(today.plusDays(1)).targetAmount(valueOf(100)).build()));
        var result = days();
        assertEquals(Status.OVERDUE, result.get(8).events().getFirst().status());
        assertEquals(Status.COMPLETED, result.get(9).events().getFirst().status());
        assertEquals(Status.DUE_TODAY, result.get(9).events().getLast().status());
        assertEquals(valueOf(90), result.get(10).events().getFirst().amount());
        assertTrue(result.stream().allMatch(d -> d.bookings() == 0 && d.income().signum() == 0 && d.expense().signum() == 0));
        assertEquals(TEN, wallet.getBalance());
    }

    @Test
    void calendarShowsUnpaidInstallmentAmountWithoutBookingASecondExpense() {
        var loan = DebtLoan.builder().id("loan").name("Khoản vay").remainingAmount(valueOf(9_000_000))
                .monthlyPayment(valueOf(3_000_000)).installmentPaid(valueOf(1_200_000))
                .nextPaymentDate(today).build();
        when(loans.findByUserIdAndIsActiveTrueOrderByCreatedAtDesc("u")).thenReturn(List.of(loan));
        var day = days().get(9);
        assertEquals(valueOf(1_800_000), day.events().getFirst().amount());
        assertEquals(RecurringFrequency.MONTHLY, day.events().getFirst().frequency());
        assertEquals(ZERO, day.expense());
    }

    @Test
    void internalTransfersCountOnceButDoNotInflateCashFlow() {
        var row = mock(TransactionRepository.CalendarTotal.class);
        when(row.getBookingDate()).thenReturn(today);
        when(row.getBookings()).thenReturn(1L);
        when(row.getKind()).thenReturn(TransactionType.TRANSFER);
        when(row.getAmount()).thenReturn(TEN);
        when(transactions.calendarTotals("u", start.atStartOfDay(), end.atStartOfDay())).thenReturn(List.of(row));
        var day = days().get(9);
        assertEquals(1L, day.bookings());
        assertEquals(ZERO, day.income());
        assertEquals(ZERO, day.expense());
    }

    @Test
    void rejectsInvalidMonthBeforeReadingData() {
        assertThrows(AppException.class, () -> service.month("2028-13"));
        assertThrows(AppException.class, () -> service.month("2028-1"));
        verifyNoInteractions(transactions, schedules, loans, receivables, goals);
    }
}
