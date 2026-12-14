package org.example.backend.service.analytics;

import org.example.backend.dto.request.analytics.ForecastRequest;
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
import org.example.backend.repository.wallet.WalletRepository;
import org.junit.jupiter.api.Test;

import java.time.LocalDate;
import java.util.List;
import java.util.Set;

import static java.math.BigDecimal.*;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class ForecastServiceTest {
    private final WalletRepository wallets = mock(WalletRepository.class);
    private final TransactionRepository transactions = mock(TransactionRepository.class);
    private final RecurringTransactionRepository schedules = mock(RecurringTransactionRepository.class);
    private final DebtLoanRepository loans = mock(DebtLoanRepository.class);
    private final DebtReceivableRepository receivables = mock(DebtReceivableRepository.class);
    private final SavingGoalRepository goals = mock(SavingGoalRepository.class);
    private final ForecastService service = new ForecastService(null, wallets, transactions, schedules, loans, receivables, goals);
    private final LocalDate start = LocalDate.of(2026, 12, 13);
    private final Wallet cash = Wallet.builder().id("cash").type(WalletType.CASH).balance(valueOf(100)).build();
    private final Wallet bank = Wallet.builder().id("bank").type(WalletType.BANK).balance(valueOf(200)).build();
    private final Wallet saving = Wallet.builder().id("saving").type(WalletType.SAVING).balance(valueOf(500)).build();

    private RecurringTransaction transfer(Wallet to) {
        return RecurringTransaction.builder().wallet(cash).destinationWallet(to)
                .type(TransactionType.TRANSFER).amount(TEN).frequency(RecurringFrequency.DAILY)
                .nextRunDate(start).endDate(start.plusDays(2)).build();
    }

    @Test
    void ignoresInternalTransfersAndOffsetsScheduledGoalDeposits() {
        var credit = Wallet.builder().id("credit").type(WalletType.CREDIT).balance(valueOf(9000)).build();
        var hidden = Wallet.builder().id("hidden").type(WalletType.CASH).includeInTotal(false).balance(ONE).build();
        when(wallets.findByUserIdAndIsActiveTrue("u")).thenReturn(List.of(cash, bank, saving, credit, hidden));
        when(schedules.findByUserIdAndIsDeletedFalseOrderByCreatedAtDesc("u")).thenReturn(List.of(transfer(bank), transfer(saving)));
        when(goals.findByUserIdAndIsDeletedFalseOrderByCreatedAtDesc("u")).thenReturn(List.of(
                SavingGoal.builder().wallet(saving).targetAmount(valueOf(570)).targetDate(start.plusDays(6)).build()));
        var result = service.project("u", start, ForecastRequest.builder().days(7).savings(true).build());
        assertEquals(valueOf(300), result.getOpening());
        assertEquals(valueOf(70), result.getProjected().expense());
        assertEquals(valueOf(230), result.getProjected().closing());
        assertEquals(3, result.getDays().stream().flatMap(day -> day.entries().stream()).count());
        assertEquals(valueOf(100), cash.getBalance());
        verify(wallets, never()).save(any());
        verify(transactions, never()).save(any());
    }

    @Test
    void requiresOptInForOutstandingDebtAndReceivables() {
        when(wallets.findByUserIdAndIsActiveTrue("u")).thenReturn(List.of(cash));
        when(loans.findByUserIdAndIsActiveTrueOrderByCreatedAtDesc("u")).thenReturn(List.of(
                DebtLoan.builder().id("loan").dueDate(start).remainingAmount(valueOf(50)).build()));
        when(receivables.findByUserIdAndIsActiveTrueOrderByCreatedAtDesc("u")).thenReturn(List.of(
                DebtReceivable.builder().dueDate(start.plusDays(1)).remainingAmount(TEN).build()));
        var standard = service.project("u", start, new ForecastRequest());
        assertEquals(valueOf(100), standard.getProjected().closing());
        var selected = service.project("u", start, ForecastRequest.builder().days(90)
                .loanIds(Set.of("loan")).receivables(true).build());
        assertEquals(valueOf(60), selected.getProjected().closing());
        assertEquals(90, selected.getDays().size());
    }

    @Test
    void matchesMonthEndScheduleAndSkipsPausedRows() {
        var jan = LocalDate.of(2028, 1, 31);
        var salary = RecurringTransaction.builder().nextRunDate(jan).wallet(cash).type(TransactionType.INCOME)
                .frequency(RecurringFrequency.MONTHLY).amount(TEN).build();
        var paused = transfer(saving);
        paused.setIsActive(false);
        when(wallets.findByUserIdAndIsActiveTrue("u")).thenReturn(List.of(cash, saving));
        when(schedules.findByUserIdAndIsDeletedFalseOrderByCreatedAtDesc("u")).thenReturn(List.of(salary, paused));
        var result = service.project("u", jan, new ForecastRequest());
        assertEquals(valueOf(120), result.getProjected().closing());
        assertEquals(LocalDate.of(2028, 2, 29), result.getDays().getLast().date());
        assertEquals(jan, salary.getNextRunDate());
    }

    @Test
    void purchaseAffectsOnlySelectedDateAndUsesSamePaymentScheduleInBothScenarios() {
        var account = Wallet.builder().id("account").type(WalletType.BANK).balance(valueOf(10_000_000)).build();
        var purchase = start.plusDays(1);
        var rentDate = start.plusDays(3);
        var rent = RecurringTransaction.builder().wallet(account).note("Tiền nhà").type(TransactionType.EXPENSE)
                .amount(valueOf(2_000_000)).frequency(RecurringFrequency.MONTHLY).nextRunDate(rentDate).build();
        when(wallets.findByUserIdAndIsActiveTrue("u")).thenReturn(List.of(account));
        when(schedules.findByUserIdAndIsDeletedFalseOrderByCreatedAtDesc("u")).thenReturn(List.of(rent));
        when(loans.findByUserIdAndIsActiveTrueOrderByCreatedAtDesc("u")).thenReturn(List.of(
                DebtLoan.builder().id("loan").name("Khoản vay").remainingAmount(valueOf(12_000_000))
                        .monthlyPayment(valueOf(3_000_000)).nextPaymentDate(start.plusDays(2))
                        .dueDate(start.plusMonths(3)).build()));

        var result = service.project("u", start, ForecastRequest.builder().days(7)
                .expense(new ForecastRequest.Expense("Điện thoại", purchase, valueOf(6_000_000))).build());

        assertEquals(valueOf(10_000_000), result.getDays().getFirst().balance());
        assertEquals(valueOf(4_000_000), result.getDays().get(1).balance());
        assertEquals(valueOf(3_000_000), result.getOutflows().loans());
        assertEquals(valueOf(2_000_000), result.getOutflows().recurring());
        assertEquals(valueOf(5_000_000), result.getBaseline().closing());
        assertEquals(valueOf(-1_000_000), result.getProjected().closing());
        assertEquals(rentDate, result.getProjected().firstShortfall());
    }

    @Test
    void installmentDatesRetainMonthEndAnchorAndFullPayoffReplacesInstallments() {
        var first = LocalDate.of(2026, 1, 31);
        var maturity = LocalDate.of(2026, 3, 31);
        when(loans.findByUserIdAndIsActiveTrueOrderByCreatedAtDesc("u")).thenReturn(List.of(
                DebtLoan.builder().id("loan").name("Khoản vay").remainingAmount(valueOf(50))
                        .monthlyPayment(TEN).nextPaymentDate(first).dueDate(maturity).build()));

        var standard = service.project("u", first, ForecastRequest.builder().days(90).build());
        var dates = standard.getDays().stream()
                .filter(day -> day.entries().stream().anyMatch(entry -> "LOAN".equals(entry.kind())))
                .map(day -> day.date()).toList();
        assertEquals(List.of(first, LocalDate.of(2026, 2, 28), maturity), dates);
        assertEquals(valueOf(30), standard.getOutflows().loans());

        var payoff = service.project("u", first, ForecastRequest.builder().days(90).loanIds(Set.of("loan")).build());
        assertEquals(valueOf(50), payoff.getOutflows().loans());
        assertEquals(1, payoff.getDays().stream().flatMap(day -> day.entries().stream())
                .filter(entry -> "LOAN".equals(entry.kind())).count());
    }

    @Test
    void forecastsOnlyUnpaidPartOfCurrentInstallmentAndRestoresAnchorNextMonth() {
        var first = LocalDate.of(2026, 2, 28);
        when(loans.findByUserIdAndIsActiveTrueOrderByCreatedAtDesc("u")).thenReturn(List.of(
                DebtLoan.builder().id("loan").name("Khoản vay").remainingAmount(valueOf(9_000_000))
                        .monthlyPayment(valueOf(3_000_000)).installmentPaid(valueOf(1_200_000))
                        .installmentDay(31).nextPaymentDate(first).dueDate(LocalDate.of(2026, 3, 31)).build()));
        var result = service.project("u", first, ForecastRequest.builder().days(90).build());
        var paymentDays = result.getDays().stream().filter(day -> !day.entries().isEmpty()).toList();
        assertEquals(List.of(first, LocalDate.of(2026, 3, 31)), paymentDays.stream().map(day -> day.date()).toList());
        assertEquals(valueOf(-1_800_000), paymentDays.getFirst().entries().getFirst().amount());
        assertEquals(valueOf(4_800_000), result.getOutflows().loans());
    }

    @Test
    void staleInstallmentDateDoesNotInventPayments() {
        when(loans.findByUserIdAndIsActiveTrueOrderByCreatedAtDesc("u")).thenReturn(List.of(
                DebtLoan.builder().id("loan").name("Khoản vay").remainingAmount(valueOf(50))
                        .monthlyPayment(TEN).nextPaymentDate(start.minusDays(1)).build()));
        var result = service.project("u", start, new ForecastRequest());
        assertEquals(ZERO, result.getOutflows().loans());
        assertTrue(result.getNotices().stream().anyMatch(note -> note.contains("ngày trả kỳ tiếp theo đã qua")));
    }

    @Test
    void rejectsUnsupportedPeriodsAndOutOfRangeSimulation() {
        assertThrows(AppException.class, () -> service.project("u", start, ForecastRequest.builder().days(8).build()));
        assertThrows(AppException.class, () -> service.project("u", start, ForecastRequest.builder()
                .days(7).expense(new ForecastRequest.Expense("Demo", start.plusDays(7), TEN)).build()));
    }
}
