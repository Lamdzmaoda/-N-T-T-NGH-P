package org.example.backend.service.analytics;

import org.example.backend.entity.*;
import org.example.backend.entity.User.User;
import org.example.backend.entity.debt.DebtLoan;
import org.example.backend.dto.request.debt.DebtLoanUpdateRequest;
import org.example.backend.dto.request.debt.DebtLoanRequest;
import org.example.backend.enums.*;
import org.example.backend.repository.budget.BudgetRepository;
import org.example.backend.repository.debt.DebtLoanRepository;
import org.example.backend.repository.transaction.TransactionRepository;
import org.example.backend.repository.wallet.WalletRepository;
import org.example.backend.service.auth.AuthenticationService;
import org.example.backend.service.debt.DebtLoanService;
import org.junit.jupiter.api.Test;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import static java.math.BigDecimal.valueOf;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class HealthScoreTest {
    private final TransactionRepository transactions = mock(TransactionRepository.class);
    private final DebtLoanRepository loans = mock(DebtLoanRepository.class);
    private final WalletRepository wallets = mock(WalletRepository.class);
    private final BudgetRepository budgets = mock(BudgetRepository.class);
    private final HealthService health = new HealthService(null, transactions, loans, wallets, budgets);
    private final LocalDate day = LocalDate.of(2026, 12, 13);
    private final Category food = Category.builder().id("food").build();

    private Transaction expense(LocalDate date, int amount) {
        return Transaction.builder().amount(valueOf(amount)).transactionDate(date.atStartOfDay())
                .category(food).type(TransactionType.EXPENSE).build();
    }

    private void history() {
        when(transactions.findDashboardTransactionsBetween(eq("u"), any(), any())).thenReturn(List.of(
                Transaction.builder().amount(valueOf(1000)).type(TransactionType.INCOME).transactionDate(day.atStartOfDay()).build(),
                Transaction.builder().amount(valueOf(9000)).type(TransactionType.TRANSFER).transactionDate(day.atStartOfDay()).build(),
                expense(day, 600), expense(day.minusMonths(1), 500), expense(day.minusMonths(2), 500),
                expense(day.minusMonths(3), 500), expense(day.minusMonths(1).plusDays(1), 300)));
        when(wallets.findByUserIdAndIsActiveTrue("u")).thenReturn(List.of(
                Wallet.builder().balance(valueOf(2100)).includeInTotal(true).type(WalletType.CASH).build(),
                Wallet.builder().balance(valueOf(9000)).includeInTotal(true).type(WalletType.CREDIT).build()));
        when(budgets.findByUserIdAndMonthAndYear("u", 12, 2026)).thenReturn(List.of(
                Budget.builder().category(food).amount(valueOf(500)).build(),
                Budget.builder().category(Category.builder().id("other").build()).amount(valueOf(500)).build()));
    }

    @Test
    void fiveFactorsUseComparableDaysAndNeverOffsetCategoryExcess() {
        history();
        when(loans.findByUserIdAndIsActiveTrueOrderByCreatedAtDesc("u")).thenReturn(List.of(
                DebtLoan.builder().remainingAmount(valueOf(5000)).monthlyPayment(valueOf(100)).dueDate(day.minusDays(7)).build()));
        var result = health.calculate("u", day, true);
        assertEquals(100, result.getAvailable());
        assertEquals(List.of(25, 15, 17, 15, 12), result.getCriteria().stream().map(c -> c.earned()).toList());
        assertEquals(84, result.getScore());
    }

    @Test
    void onePriorMonthIsEnoughForSpendingComparisonAndReserve() {
        history();
        when(transactions.findDashboardTransactionsBetween(eq("u"), any(), any())).thenReturn(List.of(
                expense(day, 600), expense(day.minusMonths(1), 500), expense(day.minusMonths(1).plusDays(1), 300)));
        var criteria = health.calculate("u", day, true).getCriteria();
        assertEquals(15, criteria.get(1).earned());
        assertTrue(criteria.get(1).detail().contains("1 tháng đối chiếu"));
        assertEquals(12, criteria.get(3).earned());
        assertTrue(criteria.get(3).detail().contains("800 ₫/tháng"));
    }

    @Test
    void reserveCanEstimateAfterSevenDaysWithoutAPriorMonth() {
        history();
        when(transactions.findDashboardTransactionsBetween(eq("u"), any(), any()))
                .thenReturn(List.of(expense(day.minusDays(6), 700)));
        var criteria = health.calculate("u", day, true).getCriteria();
        assertEquals(0, criteria.get(1).available());
        assertTrue(criteria.get(3).detail().contains("3.000 ₫/tháng"));
        assertTrue(criteria.get(3).detail().contains("7 ngày"));
        assertEquals(0, health.calculate("u", day.minusDays(1), true).getCriteria().get(3).available());
    }

    @Test
    void shortHistoryAcrossMonthBoundaryStillUsesDailySpending() {
        history();
        var startOfMonth = day.withDayOfMonth(1);
        when(transactions.findDashboardTransactionsBetween(eq("u"), any(), any())).thenReturn(List.of(
                expense(startOfMonth.minusDays(3), 400), expense(startOfMonth, 300)));
        var reserve = health.calculate("u", startOfMonth.plusDays(3), true).getCriteria().get(3);
        assertTrue(reserve.detail().contains("3.000 ₫/tháng"), reserve.detail());
        assertTrue(reserve.detail().contains("7 ngày"));
    }

    @Test
    void threeMonthReserveUsesMedianInsteadOfAnUnusuallyExpensiveMonth() {
        history();
        when(transactions.findDashboardTransactionsBetween(eq("u"), any(), any())).thenReturn(List.of(
                expense(day.minusMonths(1), 600), expense(day.minusMonths(2), 700), expense(day.minusMonths(3), 1700)));
        var reserve = health.calculate("u", day, true).getCriteria().get(3);
        assertTrue(reserve.detail().contains("700 ₫/tháng"));
        assertEquals(15, reserve.earned());
    }

    @Test
    void legacyLoanOnlyScoresDueDateAndCannotInflateReserves() {
        history();
        when(loans.findByUserIdAndIsActiveTrueOrderByCreatedAtDesc("u")).thenReturn(List.of(
                DebtLoan.builder().remainingAmount(valueOf(5000)).dueDate(day.minusDays(31)).build()));
        var result = health.calculate("u", day, true);
        assertEquals(8, result.getCriteria().get(2).available());
        assertEquals(0, result.getCriteria().get(2).earned());
        assertEquals(68, result.getAvailable());
        assertEquals(76, result.getScore());
    }

    @Test
    void paidLoanDoesNotAutomaticallyGiveTwentyPoints() {
        history();
        when(loans.findByUserIdAndIsActiveTrueOrderByCreatedAtDesc("u")).thenReturn(List.of(
                DebtLoan.builder().status(DebtLoanStatus.PAID).remainingAmount(valueOf(0)).build()));
        assertEquals(80, health.calculate("u", day, false).getAvailable());
        assertEquals(100, health.calculate("u", day, true).getAvailable());
    }

    @Test
    void noDataHasNoScore() {
        assertNull(health.calculate("u", day, true).getScore());
    }

    @Test
    void termLoanRecordsPaymentWithoutCreatingAWalletOrBookingCash() {
        var auth = mock(AuthenticationService.class);
        when(auth.getUserByContext()).thenReturn(User.builder().id("u").build());
        when(loans.save(any(DebtLoan.class))).thenAnswer(invocation -> invocation.getArgument(0));
        var service = new DebtLoanService(loans, null, wallets, transactions, null, auth);
        var result = service.createDebtLoan(DebtLoanRequest.builder().type(DebtLoanType.TERM_LOAN)
                .name("Test").lenderName("Bank").principalAmount(valueOf(5000)).monthlyPayment(valueOf(500))
                .disburseToWallet(false).build());
        assertEquals(valueOf(500), result.getMonthlyPayment());
        assertEquals(valueOf(5000), result.getRemainingAmount());
        assertNull(result.getWalletId());
        verifyNoInteractions(transactions);
    }

    @Test
    void partialUpdatePreservesPaymentUnlessExplicitlyCleared() {
        var auth = mock(AuthenticationService.class);
        when(auth.getUserByContext()).thenReturn(User.builder().id("u").build());
        var service = new DebtLoanService(loans, null, wallets, transactions, null, auth);
        var loan = DebtLoan.builder().remainingAmount(valueOf(5000)).build();
        when(loans.findByIdAndUserIdForUpdate("loan", "u")).thenReturn(Optional.of(loan));
        when(loans.save(loan)).thenReturn(loan);
        var update = DebtLoanUpdateRequest.builder().monthlyPayment(valueOf(700)).build();
        assertEquals(valueOf(700), service.updateDebtLoan("loan", update).getMonthlyPayment());
        assertEquals(valueOf(700), service.updateDebtLoan("loan", DebtLoanUpdateRequest.builder().build()).getMonthlyPayment());
        assertNull(service.updateDebtLoan("loan", DebtLoanUpdateRequest.builder().clearMonthlyPayment(true).build()).getMonthlyPayment());
        assertEquals(valueOf(5000), loan.getRemainingAmount());
    }
}
