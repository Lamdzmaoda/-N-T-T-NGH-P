package org.example.backend.service.recurring;

import org.example.backend.entity.Category;
import org.example.backend.entity.User.User;
import org.example.backend.entity.Wallet;
import org.example.backend.entity.recurring.RecurringTransaction;
import org.example.backend.enums.CategoryType;
import org.example.backend.enums.NotificationType;
import org.example.backend.enums.RecurringFrequency;
import org.example.backend.enums.TransactionType;
import org.example.backend.enums.WalletType;
import org.example.backend.exception.AppException;
import org.example.backend.exception.ErrorCode;
import org.example.backend.repository.categories.CategoryRepository;
import org.example.backend.repository.recurring.RecurringTransactionRepository;
import org.example.backend.repository.wallet.WalletRepository;
import org.example.backend.service.notification.NotificationPushService;
import org.example.backend.service.transaction.TransactionService;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class RecurringTransactionProcessorTest {

    @Mock RecurringTransactionRepository recurringTransactionRepository;
    @Mock WalletRepository walletRepository;
    @Mock CategoryRepository categoryRepository;
    @Mock TransactionService transactionService;
    @Mock NotificationPushService notificationPushService;

    @InjectMocks RecurringTransactionProcessor processor;

    private final User user = User.builder().id("user-1").username("moniq").build();
    private final Wallet wallet = Wallet.builder()
            .id("wallet-1").user(user).name("Ví ăn chơi").type(WalletType.CASH).build();
    private final Category category = Category.builder()
            .id("cat-1").name("Ăn uống").type(CategoryType.EXPENSE).build();

    private RecurringTransaction schedule(LocalDate nextRunDate, LocalDate endDate) {
        return RecurringTransaction.builder()
                .id("schedule-1")
                .user(user)
                .wallet(wallet)
                .category(category)
                .type(TransactionType.EXPENSE)
                .amount(new BigDecimal("5000"))
                .note("Tiền ăn")
                .frequency(RecurringFrequency.DAILY)
                .startDate(nextRunDate)
                .nextRunDate(nextRunDate)
                .endDate(endDate)
                .isActive(true)
                .isDeleted(false)
                .build();
    }

    private void stubLookups(RecurringTransaction schedule) {
        when(recurringTransactionRepository.findById("schedule-1")).thenReturn(Optional.of(schedule));
        when(walletRepository.findByIdAndUserIdAndIsActiveTrue("wallet-1", "user-1"))
                .thenReturn(Optional.of(wallet));
        when(categoryRepository.findById("cat-1")).thenReturn(Optional.of(category));
    }

    @Test
    void catchUp_createsOneTransactionPerMissedDay_andAdvancesNextRunDate() {
        LocalDate today = LocalDate.now();
        RecurringTransaction schedule = schedule(today.minusDays(2), null);
        stubLookups(schedule);

        processor.processOne("schedule-1");

        ArgumentCaptor<LocalDateTime> dateCaptor = ArgumentCaptor.forClass(LocalDateTime.class);
        verify(transactionService, times(3)).createGeneratedTransaction(
                eq(user), eq(wallet), eq(category), eq(TransactionType.EXPENSE),
                eq(new BigDecimal("5000")), eq("Tiền ăn"), dateCaptor.capture(), eq(schedule));

        assertThat(dateCaptor.getAllValues()).containsExactly(
                today.minusDays(2).atTime(8, 0),
                today.minusDays(1).atTime(8, 0),
                today.atTime(8, 0));
        assertThat(schedule.getNextRunDate()).isEqualTo(today.plusDays(1));
        assertThat(schedule.getLastRunDate()).isEqualTo(today);
        assertThat(schedule.getIsActive()).isTrue();
        verify(notificationPushService, times(1)).notify(eq(user), eq("Đã tạo giao dịch định kỳ"),
                anyString(), eq(NotificationType.RECURRING_EXECUTED), eq("/transactions"));
    }

    @Test
    void whenEndDateReached_stopsAtEndDate_andDeactivatesSchedule() {
        LocalDate today = LocalDate.now();
        RecurringTransaction schedule = schedule(today.minusDays(2), today.minusDays(1));
        stubLookups(schedule);

        processor.processOne("schedule-1");

        verify(transactionService, times(2)).createGeneratedTransaction(
                any(), any(), any(), any(), any(), any(), any(), any());
        assertThat(schedule.getIsActive()).isFalse();
        assertThat(schedule.getNextRunDate()).isEqualTo(today);

        ArgumentCaptor<String> msg = ArgumentCaptor.forClass(String.class);
        verify(notificationPushService, times(1)).notify(eq(user), eq("Đã tạo giao dịch định kỳ"),
                msg.capture(), eq(NotificationType.RECURRING_EXECUTED), eq("/transactions"));
        assertThat(msg.getValue()).contains("lịch đã kết thúc");
    }

    @Test
    void insufficientBalance_advancesSchedule_andSendsSingleAggregatedNotification() {
        LocalDate today = LocalDate.now();
        RecurringTransaction schedule = schedule(today.minusDays(2), null);
        stubLookups(schedule);
        when(transactionService.createGeneratedTransaction(any(), any(), any(), any(), any(), any(), any(), any()))
                .thenThrow(new AppException(ErrorCode.INSUFFICIENT_BALANCE));

        processor.processOne("schedule-1");

        assertThat(schedule.getNextRunDate()).isEqualTo(today.plusDays(1));
        assertThat(schedule.getLastRunDate()).isNull();

        ArgumentCaptor<String> msg = ArgumentCaptor.forClass(String.class);
        verify(notificationPushService, times(1)).notify(eq(user), eq("Giao dịch định kỳ bị bỏ qua"),
                msg.capture(), eq(NotificationType.SYSTEM), eq("/recurring-transactions"));
        assertThat(msg.getValue()).contains("bỏ qua 3 kỳ");
        verify(notificationPushService, never()).notify(eq(user), eq("Đã tạo giao dịch định kỳ"),
                anyString(), any(NotificationType.class), anyString());
    }

    @Test
    void partialFailure_summaryMentionsGeneratedAndSkippedCounts() {
        LocalDate today = LocalDate.now();
        RecurringTransaction schedule = schedule(today.minusDays(2), null);
        stubLookups(schedule);
        when(transactionService.createGeneratedTransaction(any(), any(), any(), any(), any(), any(), any(), any()))
                .thenReturn(null)
                .thenThrow(new AppException(ErrorCode.INSUFFICIENT_BALANCE))
                .thenReturn(null);

        processor.processOne("schedule-1");

        ArgumentCaptor<String> summaryMsg = ArgumentCaptor.forClass(String.class);
        verify(notificationPushService).notify(eq(user), eq("Đã tạo giao dịch định kỳ"),
                summaryMsg.capture(), eq(NotificationType.RECURRING_EXECUTED), eq("/transactions"));
        assertThat(summaryMsg.getValue())
                .contains("đã tạo 2 giao dịch")
                .contains("bỏ qua 1 kỳ");
        verify(notificationPushService).notify(eq(user), eq("Giao dịch định kỳ bị bỏ qua"),
                anyString(), eq(NotificationType.SYSTEM), eq("/recurring-transactions"));
    }

    @Test
    void missingWallet_deactivatesScheduleAndNotifies() {
        LocalDate today = LocalDate.now();
        RecurringTransaction schedule = schedule(today, null);
        when(recurringTransactionRepository.findById("schedule-1")).thenReturn(Optional.of(schedule));
        when(walletRepository.findByIdAndUserIdAndIsActiveTrue("wallet-1", "user-1"))
                .thenReturn(Optional.empty());
        when(categoryRepository.findById("cat-1")).thenReturn(Optional.of(category));

        processor.processOne("schedule-1");

        assertThat(schedule.getIsActive()).isFalse();
        verify(recurringTransactionRepository).save(schedule);
        verify(transactionService, never()).createGeneratedTransaction(
                any(), any(), any(), any(), any(), any(), any(), any());
        verify(notificationPushService).notify(eq(user), eq("Lịch giao dịch định kỳ đã tạm dừng"),
                anyString(), eq(NotificationType.SYSTEM), eq("/recurring-transactions"));
    }

    @Test
    void inactiveSchedule_doesNothing() {
        RecurringTransaction schedule = schedule(LocalDate.now(), null);
        schedule.setIsActive(false);
        when(recurringTransactionRepository.findById("schedule-1")).thenReturn(Optional.of(schedule));

        processor.processOne("schedule-1");

        verifyNoInteractions(walletRepository, categoryRepository, transactionService, notificationPushService);
        verify(recurringTransactionRepository, never()).save(any());
    }

    @Test
    void quarterlyFrequency_generatesEveryThreeMonths() {
        LocalDate today = LocalDate.now();
        LocalDate anchor = today.minusMonths(7);
        RecurringTransaction schedule = schedule(anchor, null);
        schedule.setFrequency(RecurringFrequency.QUARTERLY);
        stubLookups(schedule);

        processor.processOne("schedule-1");

        verify(transactionService, times(3)).createGeneratedTransaction(
                any(), any(), any(), any(), any(), any(), any(), any());
        assertThat(schedule.getNextRunDate())
                .isEqualTo(anchor.plusMonths(3).plusMonths(3).plusMonths(3));
        assertThat(schedule.getLastRunDate()).isEqualTo(anchor.plusMonths(6));
    }

    @Test
    void catchUp_isCappedAtMaxRunsPerInvocation() {
        LocalDate today = LocalDate.now();
        RecurringTransaction schedule = schedule(today.minusDays(40), null);
        stubLookups(schedule);

        processor.processOne("schedule-1");

        verify(transactionService, times(31)).createGeneratedTransaction(
                any(), any(), any(), any(), any(), any(), any(), any());
        assertThat(schedule.getNextRunDate()).isEqualTo(today.minusDays(9));
        assertThat(schedule.getIsActive()).isTrue();
    }
    @Test
    void existingGeneratedRun_isNotDuplicated() {
        LocalDate today = LocalDate.now();
        RecurringTransaction schedule = schedule(today, null);
        stubLookups(schedule);
        when(transactionService.isRecurringRunGenerated(
                eq("schedule-1"), eq(today.atTime(8, 0)))).thenReturn(true);

        processor.processOne("schedule-1");

        verify(transactionService, never()).createGeneratedTransaction(
                any(), any(), any(), any(), any(), any(), any(), any());
        assertThat(schedule.getNextRunDate()).isEqualTo(today.plusDays(1));
        assertThat(schedule.getLastRunDate()).isEqualTo(today);
        verify(notificationPushService, never()).notify(
                eq(user), eq("Đã tạo giao dịch định kỳ"),
                anyString(), any(NotificationType.class), anyString());
    }
    @Test
    void transferSchedule_generatesTransferWithDestinationWallet() {
        LocalDate today = LocalDate.now();
        Wallet destination = Wallet.builder().id("wallet-2").user(user)
                .name("Ví ngân hàng").type(WalletType.BANK).build();
        RecurringTransaction schedule = RecurringTransaction.builder()
                .id("schedule-1").user(user).wallet(wallet).destinationWallet(destination)
                .type(TransactionType.TRANSFER).amount(new BigDecimal("5000")).note("Nạp quỹ")
                .frequency(RecurringFrequency.DAILY).startDate(today).nextRunDate(today)
                .isActive(true).isDeleted(false).build();
        when(recurringTransactionRepository.findById("schedule-1")).thenReturn(Optional.of(schedule));
        when(walletRepository.findByIdAndUserIdAndIsActiveTrue("wallet-1", "user-1"))
                .thenReturn(Optional.of(wallet));
        when(walletRepository.findByIdAndUserIdAndIsActiveTrue("wallet-2", "user-1"))
                .thenReturn(Optional.of(destination));

        processor.processOne("schedule-1");

        verify(transactionService).createGeneratedTransfer(
                eq(user), eq(wallet), eq(destination), eq(new BigDecimal("5000")),
                eq("Nạp quỹ"), eq(today.atTime(8, 0)), eq(schedule));
        verify(transactionService, never()).createGeneratedTransaction(
                any(), any(), any(), any(), any(), any(), any(), any());
        assertThat(schedule.getNextRunDate()).isEqualTo(today.plusDays(1));
    }

    @Test
    void transferSchedule_missingDestinationWallet_deactivatesSchedule() {
        LocalDate today = LocalDate.now();
        Wallet destination = Wallet.builder().id("wallet-2").user(user)
                .name("Ví ngân hàng").type(WalletType.BANK).build();
        RecurringTransaction schedule = RecurringTransaction.builder()
                .id("schedule-1").user(user).wallet(wallet).destinationWallet(destination)
                .type(TransactionType.TRANSFER).amount(new BigDecimal("5000")).note("Nạp quỹ")
                .frequency(RecurringFrequency.DAILY).startDate(today).nextRunDate(today)
                .isActive(true).isDeleted(false).build();
        when(recurringTransactionRepository.findById("schedule-1")).thenReturn(Optional.of(schedule));
        when(walletRepository.findByIdAndUserIdAndIsActiveTrue("wallet-1", "user-1"))
                .thenReturn(Optional.of(wallet));
        when(walletRepository.findByIdAndUserIdAndIsActiveTrue("wallet-2", "user-1"))
                .thenReturn(Optional.empty());

        processor.processOne("schedule-1");

        assertThat(schedule.getIsActive()).isFalse();
        verify(transactionService, never()).createGeneratedTransfer(
                any(), any(), any(), any(), any(), any(), any());
        verify(notificationPushService).notify(eq(user), eq("Lịch giao dịch định kỳ đã tạm dừng"),
                anyString(), eq(NotificationType.SYSTEM), eq("/recurring-transactions"));
    }
}
