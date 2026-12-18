package org.example.backend.service.analytics;

import org.example.backend.entity.Transaction;
import org.example.backend.entity.User.User;
import org.example.backend.entity.Wallet;
import org.example.backend.enums.TransactionType;
import org.example.backend.repository.transaction.TransactionRepository;
import org.example.backend.repository.wallet.WalletRepository;
import org.example.backend.service.auth.AuthenticationService;
import org.junit.jupiter.api.Test;

import java.time.LocalDateTime;
import java.util.List;

import static java.math.BigDecimal.valueOf;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.Mockito.*;

class AnalyticsHistoryTest {
    @Test
    void keepsRecordedSalaryWhenOldWalletIsInactiveAndIgnoresTransfers() {
        var transactions = mock(TransactionRepository.class);
        var auth = mock(AuthenticationService.class);
        var wallets = mock(WalletRepository.class);
        var service = new AnalyticsService(transactions, auth, wallets);
        when(auth.getUserByContext()).thenReturn(User.builder().id("u").build());
        var old = Wallet.builder().isActive(false).includeInTotal(false).build();
        var bank = Wallet.builder().isActive(true).includeInTotal(true).balance(valueOf(15674000)).build();
        when(wallets.findByUserIdAndIsActiveTrue("u")).thenReturn(List.of(bank));
        var date = LocalDateTime.of(2026, 12, 16, 12, 0);
        var entries = List.of(
                Transaction.builder().type(TransactionType.INCOME).amount(valueOf(9000000)).wallet(old).transactionDate(date).build(),
                Transaction.builder().type(TransactionType.INCOME).amount(valueOf(21000000)).wallet(bank).transactionDate(date).build(),
                Transaction.builder().type(TransactionType.TRANSFER).amount(valueOf(3000000)).wallet(bank).transactionDate(date).build(),
                Transaction.builder().type(TransactionType.EXPENSE).amount(valueOf(18577000)).wallet(bank).transactionDate(date).build());
        when(transactions.findByUserIdAndIsDeletedIsFalseAndTransactionDateBetweenOrderByTransactionDateDesc(
                eq("u"), any(), any())).thenAnswer(call ->
                date.isBefore(call.getArgument(2, LocalDateTime.class)) ? entries : List.of());
        var summary = service.getDashboardSummary(12, 2026);
        assertEquals(valueOf(30000000), summary.getTotalIncome());
        assertEquals(valueOf(11423000), summary.getTotalSavings());
        assertEquals(summary.getTotalIncome(), service.getCashFlow(2026).get(11).getIncome());
    }
}
