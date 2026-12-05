package org.example.backend.service.transaction;

import org.example.backend.entity.Category;
import org.example.backend.entity.Transaction;
import org.example.backend.entity.User.User;
import org.example.backend.entity.Wallet;
import org.example.backend.entity.recurring.RecurringTransaction;
import org.example.backend.enums.CategoryType;
import org.example.backend.enums.RecurringFrequency;
import org.example.backend.enums.TransactionType;
import org.example.backend.enums.WalletType;
import org.example.backend.event.createEvent.TransactionCreatedEvent;
import org.example.backend.mapper.transaction.TransactionMapper;
import org.example.backend.repository.categories.CategoryRepository;
import org.example.backend.repository.debt.DebtLoanRepository;
import org.example.backend.repository.transaction.TransactionRepository;
import org.example.backend.repository.wallet.WalletRepository;
import org.example.backend.service.auth.AuthenticationService;
import org.example.backend.service.report.ExcelExportService;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.context.ApplicationEventPublisher;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class TransactionServiceGeneratedTest {

    @Mock TransactionRepository transactionRepository;
    @Mock WalletRepository walletRepository;
    @Mock CategoryRepository categoryRepository;
    @Mock AuthenticationService authenticationService;
    @Mock TransactionMapper transactionMapper;
    @Mock ApplicationEventPublisher eventPublisher;
    @Mock ExcelExportService excelExportService;
    @Mock DebtLoanRepository debtLoanRepository;

    @InjectMocks TransactionService transactionService;

    @Test
    void createGeneratedTransaction_linksRecurringSchedule_andDebitsWallet() {
        User user = User.builder().id("user-1").username("moniq").build();
        Wallet wallet = Wallet.builder().id("wallet-1").user(user).name("Ví ăn chơi")
                .type(WalletType.CASH).balance(new BigDecimal("100000")).build();
        Category category = Category.builder().id("cat-1").name("Ăn uống")
                .type(CategoryType.EXPENSE).build();
        RecurringTransaction schedule = RecurringTransaction.builder()
                .id("schedule-1").user(user).wallet(wallet).category(category)
                .type(TransactionType.EXPENSE).amount(new BigDecimal("5000"))
                .frequency(RecurringFrequency.DAILY)
                .startDate(LocalDate.of(2026, 12, 1))
                .nextRunDate(LocalDate.of(2026, 12, 1))
                .build();
        when(transactionRepository.save(any(Transaction.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        Transaction saved = transactionService.createGeneratedTransaction(
                user, wallet, category, TransactionType.EXPENSE, new BigDecimal("5000"),
                "Tiền ăn", LocalDateTime.of(2026, 12, 1, 8, 0), schedule);

        assertThat(saved.getRecurring()).isSameAs(schedule);
        assertThat(saved.getBalanceAfter()).isEqualByComparingTo("95000");
        assertThat(wallet.getBalance()).isEqualByComparingTo("95000");
        assertThat(saved.getTransactionDate()).isEqualTo(LocalDateTime.of(2026, 12, 1, 8, 0));
        verify(walletRepository).save(wallet);
        verify(eventPublisher).publishEvent(any(TransactionCreatedEvent.class));
    }
    @Test
    void createGeneratedTransfer_movesMoneyBetweenWallets_andLinksSchedule() {
        User user = User.builder().id("user-1").username("moniq").build();
        Wallet source = Wallet.builder().id("wallet-1").user(user).name("Ví chính")
                .type(WalletType.CASH).balance(new BigDecimal("100000")).build();
        Wallet destination = Wallet.builder().id("wallet-2").user(user).name("Ví tiết kiệm")
                .type(WalletType.SAVING).balance(new BigDecimal("50000")).build();
        RecurringTransaction schedule = RecurringTransaction.builder()
                .id("schedule-2").user(user).wallet(source).destinationWallet(destination)
                .type(TransactionType.TRANSFER).amount(new BigDecimal("5000"))
                .frequency(RecurringFrequency.MONTHLY)
                .startDate(LocalDate.of(2026, 12, 1))
                .nextRunDate(LocalDate.of(2026, 12, 1))
                .build();
        when(transactionRepository.save(any(Transaction.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        Transaction saved = transactionService.createGeneratedTransfer(
                user, source, destination, new BigDecimal("5000"), "Nạp tiết kiệm",
                LocalDateTime.of(2026, 12, 1, 8, 0), schedule);

        assertThat(saved.getType()).isEqualTo(TransactionType.TRANSFER);
        assertThat(saved.getWallet()).isSameAs(source);
        assertThat(saved.getDestinationWallet()).isSameAs(destination);
        assertThat(saved.getRecurring()).isSameAs(schedule);
        assertThat(source.getBalance()).isEqualByComparingTo("95000");
        assertThat(destination.getBalance()).isEqualByComparingTo("55000");
        verify(walletRepository).save(source);
        verify(walletRepository).save(destination);
    }

}
