package org.example.backend.service.recurring;

import org.example.backend.dto.request.recurring.RecurringTransactionRequest;
import org.example.backend.dto.response.recurring.RecurringTransactionResponse;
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
import org.example.backend.mapper.recurring.RecurringTransactionMapper;
import org.example.backend.repository.categories.CategoryRepository;
import org.example.backend.repository.notification.NotificationRepository;
import org.example.backend.repository.recurring.RecurringTransactionRepository;
import org.example.backend.repository.wallet.WalletRepository;
import org.example.backend.service.auth.AuthenticationService;
import org.example.backend.service.notification.NotificationPushService;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class RecurringTransactionServiceTest {

    @Mock RecurringTransactionRepository recurringTransactionRepository;
    @Mock WalletRepository walletRepository;
    @Mock CategoryRepository categoryRepository;
    @Mock AuthenticationService authenticationService;
    @Mock RecurringTransactionProcessor recurringTransactionProcessor;
    @Mock RecurringTransactionMapper recurringTransactionMapper;
    @Mock NotificationRepository notificationRepository;
    @Mock NotificationPushService notificationPushService;

    @InjectMocks RecurringTransactionService service;

    private final User user = User.builder().id("user-1").username("moniq").build();
    private final Wallet wallet = Wallet.builder()
            .id("wallet-1").user(user).name("Ví ăn chơi").type(WalletType.CASH).build();
    private final Category category = Category.builder()
            .id("cat-1").name("Ăn uống").type(CategoryType.EXPENSE).build();

    private RecurringTransactionRequest request(LocalDate start, LocalDate end, Integer leadDays) {
        return RecurringTransactionRequest.builder()
                .walletId("wallet-1")
                .categoryId("cat-1")
                .amount(new BigDecimal("5000"))
                .type(TransactionType.EXPENSE)
                .frequency(RecurringFrequency.DAILY)
                .startDate(start)
                .endDate(end)
                .reminderDaysBefore(leadDays)
                .note("Tiền ăn")
                .build();
    }

    private RecurringTransaction existing(LocalDate nextRunDate, LocalDate endDate, boolean active) {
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
                .isActive(active)
                .isDeleted(false)
                .build();
    }

    private void stubCreateLookups() {
        when(authenticationService.getUserByContext()).thenReturn(user);
        when(walletRepository.findByIdAndUserIdAndIsActiveTrue("wallet-1", "user-1"))
                .thenReturn(Optional.of(wallet));
        when(categoryRepository.findById("cat-1")).thenReturn(Optional.of(category));
    }

    @Test
    void create_whenEndDateBeforeStartDate_throws() {
        stubCreateLookups();
        LocalDate today = LocalDate.now();

        AppException ex = assertThrows(AppException.class,
                () -> service.create(request(today, today.minusDays(1), null)));

        assertThat(ex.getErrorCode()).isEqualTo(ErrorCode.RECURRING_INVALID_DATE_RANGE);
        verify(recurringTransactionRepository, never()).save(any());
    }

    @Test
    void create_persistsEndDateReminderDays_andNextRunDateEqualsStartDate() {
        stubCreateLookups();
        LocalDate start = LocalDate.now().plusDays(1);
        LocalDate end = start.plusDays(10);
        RecurringTransactionResponse expected = RecurringTransactionResponse.builder().id("schedule-1").build();
        when(recurringTransactionRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));
        when(recurringTransactionMapper.toResponse(any())).thenReturn(expected);

        RecurringTransactionResponse result = service.create(request(start, end, 2));

        ArgumentCaptor<RecurringTransaction> captor = ArgumentCaptor.forClass(RecurringTransaction.class);
        verify(recurringTransactionRepository).save(captor.capture());
        RecurringTransaction saved = captor.getValue();
        assertThat(saved.getEndDate()).isEqualTo(end);
        assertThat(saved.getReminderDaysBefore()).isEqualTo(2);
        assertThat(saved.getStartDate()).isEqualTo(start);
        assertThat(saved.getNextRunDate()).isEqualTo(start);
        assertThat(saved.getWallet()).isEqualTo(wallet);
        assertThat(result).isSameAs(expected);
    }

    @Test
    void create_withoutStartDate_defaultsToToday() {
        stubCreateLookups();
        RecurringTransactionResponse expected = RecurringTransactionResponse.builder().id("schedule-1").build();
        when(recurringTransactionRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));
        when(recurringTransactionMapper.toResponse(any())).thenReturn(expected);

        service.create(request(null, null, null));

        ArgumentCaptor<RecurringTransaction> captor = ArgumentCaptor.forClass(RecurringTransaction.class);
        verify(recurringTransactionRepository).save(captor.capture());
        assertThat(captor.getValue().getStartDate()).isEqualTo(LocalDate.now());
        assertThat(captor.getValue().getNextRunDate()).isEqualTo(captor.getValue().getStartDate());
    }

    @Test
    void update_whenEndDateBeforeEffectiveStartDate_throws() {
        RecurringTransaction existing = existing(LocalDate.now().plusDays(5), null, true);
        when(authenticationService.getUserByContext()).thenReturn(user);
        when(recurringTransactionRepository.findByIdAndUserIdAndIsDeletedFalse("schedule-1", "user-1"))
                .thenReturn(Optional.of(existing));
        when(walletRepository.findByIdAndUserIdAndIsActiveTrue("wallet-1", "user-1"))
                .thenReturn(Optional.of(wallet));
        when(categoryRepository.findById("cat-1")).thenReturn(Optional.of(category));

        AppException ex = assertThrows(AppException.class,
                () -> service.update("schedule-1", request(null, LocalDate.now().minusDays(1), null)));

        assertThat(ex.getErrorCode()).isEqualTo(ErrorCode.RECURRING_INVALID_DATE_RANGE);
        verify(recurringTransactionRepository, never()).save(any());
    }

    @Test
    void toggle_whenActivatingPastEndDate_throwsAlreadyEnded() {
        RecurringTransaction existing = existing(LocalDate.now(), LocalDate.now().minusDays(1), false);
        when(authenticationService.getUserByContext()).thenReturn(user);
        when(recurringTransactionRepository.findByIdAndUserIdAndIsDeletedFalse("schedule-1", "user-1"))
                .thenReturn(Optional.of(existing));

        AppException ex = assertThrows(AppException.class, () -> service.toggle("schedule-1"));

        assertThat(ex.getErrorCode()).isEqualTo(ErrorCode.RECURRING_ALREADY_ENDED);
        verify(recurringTransactionRepository, never()).save(any());
    }

    @Test
    void toggle_whenReactivatingPastNextRunDate_movesNextRunDateToToday() {
        RecurringTransaction existing = existing(LocalDate.now().minusDays(3), null, false);
        RecurringTransactionResponse expected = RecurringTransactionResponse.builder().id("schedule-1").build();
        when(authenticationService.getUserByContext()).thenReturn(user);
        when(recurringTransactionRepository.findByIdAndUserIdAndIsDeletedFalse("schedule-1", "user-1"))
                .thenReturn(Optional.of(existing));
        when(recurringTransactionRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));
        when(recurringTransactionMapper.toResponse(any())).thenReturn(expected);

        service.toggle("schedule-1");

        assertThat(existing.getIsActive()).isTrue();
        assertThat(existing.getNextRunDate()).isEqualTo(LocalDate.now());
    }

    @Test
    void sendUpcomingReminders_withinUserLeadDays_sendsOneNotification() {
        LocalDate today = LocalDate.now();
        RecurringTransaction due = existing(today.plusDays(2), null, true);
        due.setReminderDaysBefore(3);
        when(recurringTransactionRepository.findForUpcomingReminder(any(), any())).thenReturn(List.of(due));
        when(notificationRepository.existsByUserIdAndTypeAndTitleAndCreatedAtBetween(
                eq("user-1"), eq(NotificationType.RECURRING_DUE_SOON), anyString(),
                any(LocalDateTime.class), any(LocalDateTime.class))).thenReturn(false);

        service.sendUpcomingReminders();

        ArgumentCaptor<String> msg = ArgumentCaptor.forClass(String.class);
        verify(notificationPushService).notify(eq(user), eq("Kỳ định kỳ \"Tiền ăn\" sắp đến hạn"),
                msg.capture(), eq(NotificationType.RECURRING_DUE_SOON), eq("/recurring-transactions"));
        assertThat(msg.getValue()).contains("còn 2 ngày");
    }

    @Test
    void sendUpcomingReminders_outsideUserLeadDays_sendsNothing() {
        LocalDate today = LocalDate.now();
        RecurringTransaction notYet = existing(today.plusDays(5), null, true);
        notYet.setReminderDaysBefore(2);
        when(recurringTransactionRepository.findForUpcomingReminder(any(), any())).thenReturn(List.of(notYet));

        service.sendUpcomingReminders();

        verifyNoInteractions(notificationPushService);
        verify(notificationRepository, never()).existsByUserIdAndTypeAndTitleAndCreatedAtBetween(
                anyString(), any(), anyString(), any(), any());
    }

    @Test
    void sendUpcomingReminders_alreadySentToday_sendsNothing() {
        LocalDate today = LocalDate.now();
        RecurringTransaction due = existing(today.plusDays(1), null, true);
        due.setReminderDaysBefore(1);
        when(recurringTransactionRepository.findForUpcomingReminder(any(), any())).thenReturn(List.of(due));
        when(notificationRepository.existsByUserIdAndTypeAndTitleAndCreatedAtBetween(
                eq("user-1"), eq(NotificationType.RECURRING_DUE_SOON), anyString(),
                any(LocalDateTime.class), any(LocalDateTime.class))).thenReturn(true);

        service.sendUpcomingReminders();

        verifyNoInteractions(notificationPushService);
    }

    @Test
    void sendUpcomingReminders_skipsScheduleWhoseNextRunIsPastEndDate() {
        LocalDate today = LocalDate.now();
        RecurringTransaction ended = existing(today.plusDays(1), today, true);
        ended.setReminderDaysBefore(1);
        when(recurringTransactionRepository.findForUpcomingReminder(any(), any())).thenReturn(List.of(ended));

        service.sendUpcomingReminders();

        verifyNoInteractions(notificationPushService);
        verify(notificationRepository, never()).existsByUserIdAndTypeAndTitleAndCreatedAtBetween(
                anyString(), any(), anyString(), any(), any());
    }

    @Test
    void update_withPastStartDate_neverRewindsNextRunDate() {
        LocalDate today = LocalDate.now();
        RecurringTransaction existing = existing(today.plusDays(2), null, true);
        RecurringTransactionResponse expected = RecurringTransactionResponse.builder().id("schedule-1").build();
        when(authenticationService.getUserByContext()).thenReturn(user);
        when(recurringTransactionRepository.findByIdAndUserIdAndIsDeletedFalse("schedule-1", "user-1"))
                .thenReturn(Optional.of(existing));
        when(walletRepository.findByIdAndUserIdAndIsActiveTrue("wallet-1", "user-1"))
                .thenReturn(Optional.of(wallet));
        when(categoryRepository.findById("cat-1")).thenReturn(Optional.of(category));
        when(recurringTransactionRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));
        when(recurringTransactionMapper.toResponse(any())).thenReturn(expected);

        service.update("schedule-1", request(today.minusDays(3), null, null));

        assertThat(existing.getStartDate()).isEqualTo(today.minusDays(3));
        assertThat(existing.getNextRunDate()).isEqualTo(today.plusDays(2));
    }

    @Test
    void update_withFutureStartDate_movesNextRunDateForward() {
        LocalDate today = LocalDate.now();
        RecurringTransaction existing = existing(today.plusDays(1), null, true);
        RecurringTransactionResponse expected = RecurringTransactionResponse.builder().id("schedule-1").build();
        when(authenticationService.getUserByContext()).thenReturn(user);
        when(recurringTransactionRepository.findByIdAndUserIdAndIsDeletedFalse("schedule-1", "user-1"))
                .thenReturn(Optional.of(existing));
        when(walletRepository.findByIdAndUserIdAndIsActiveTrue("wallet-1", "user-1"))
                .thenReturn(Optional.of(wallet));
        when(categoryRepository.findById("cat-1")).thenReturn(Optional.of(category));
        when(recurringTransactionRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));
        when(recurringTransactionMapper.toResponse(any())).thenReturn(expected);

        service.update("schedule-1", request(today.plusDays(5), null, null));

        assertThat(existing.getNextRunDate()).isEqualTo(today.plusDays(5));
    }
    @Test
    void create_transferSchedule_requiresDestinationWallet() {
        when(authenticationService.getUserByContext()).thenReturn(user);
        when(walletRepository.findByIdAndUserIdAndIsActiveTrue("wallet-1", "user-1"))
                .thenReturn(Optional.of(wallet));
        RecurringTransactionRequest req = request(null, null, null);
        req.setType(TransactionType.TRANSFER);
        req.setCategoryId(null);

        AppException ex = assertThrows(AppException.class, () -> service.create(req));

        assertThat(ex.getErrorCode()).isEqualTo(ErrorCode.DESTINATION_WALLET_REQUIRED);
        verify(recurringTransactionRepository, never()).save(any());
    }

    @Test
    void create_transferSchedule_withSameDestination_throws() {
        when(authenticationService.getUserByContext()).thenReturn(user);
        when(walletRepository.findByIdAndUserIdAndIsActiveTrue("wallet-1", "user-1"))
                .thenReturn(Optional.of(wallet));
        RecurringTransactionRequest req = request(null, null, null);
        req.setType(TransactionType.TRANSFER);
        req.setCategoryId(null);
        req.setDestinationWalletId("wallet-1");

        AppException ex = assertThrows(AppException.class, () -> service.create(req));

        assertThat(ex.getErrorCode()).isEqualTo(ErrorCode.SAME_WALLET_TRANSFER);
        verify(recurringTransactionRepository, never()).save(any());
    }

    @Test
    void create_transferSchedule_persistsDestinationWallet_andNoCategory() {
        Wallet destination = Wallet.builder().id("wallet-2").user(user)
                .name("Ví ngân hàng").type(WalletType.BANK).build();
        when(authenticationService.getUserByContext()).thenReturn(user);
        when(walletRepository.findByIdAndUserIdAndIsActiveTrue("wallet-1", "user-1"))
                .thenReturn(Optional.of(wallet));
        when(walletRepository.findByIdAndUserIdAndIsActiveTrue("wallet-2", "user-1"))
                .thenReturn(Optional.of(destination));
        when(recurringTransactionRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));
        when(recurringTransactionMapper.toResponse(any()))
                .thenReturn(RecurringTransactionResponse.builder().id("schedule-1").build());
        RecurringTransactionRequest req = request(null, null, null);
        req.setType(TransactionType.TRANSFER);
        req.setCategoryId(null);
        req.setDestinationWalletId("wallet-2");

        service.create(req);

        ArgumentCaptor<RecurringTransaction> captor = ArgumentCaptor.forClass(RecurringTransaction.class);
        verify(recurringTransactionRepository).save(captor.capture());
        assertThat(captor.getValue().getDestinationWallet()).isEqualTo(destination);
        assertThat(captor.getValue().getCategory()).isNull();
    }
    @Test
    void skipNext_movesNextRunDateToNextPeriod() {
        RecurringTransaction existing = existing(LocalDate.now().plusDays(3), null, true);
        when(authenticationService.getUserByContext()).thenReturn(user);
        when(recurringTransactionRepository.findByIdAndUserIdAndIsDeletedFalse("schedule-1", "user-1"))
                .thenReturn(Optional.of(existing));
        when(recurringTransactionRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));
        when(recurringTransactionMapper.toResponse(any()))
                .thenReturn(RecurringTransactionResponse.builder().id("schedule-1").build());

        service.skipNext("schedule-1");

        assertThat(existing.getNextRunDate()).isEqualTo(LocalDate.now().plusDays(4));
    }

    @Test
    void skipNext_whenOverdue_skipsFromToday() {
        RecurringTransaction existing = existing(LocalDate.now().minusDays(2), null, true);
        when(authenticationService.getUserByContext()).thenReturn(user);
        when(recurringTransactionRepository.findByIdAndUserIdAndIsDeletedFalse("schedule-1", "user-1"))
                .thenReturn(Optional.of(existing));
        when(recurringTransactionRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));
        when(recurringTransactionMapper.toResponse(any()))
                .thenReturn(RecurringTransactionResponse.builder().id("schedule-1").build());

        service.skipNext("schedule-1");

        assertThat(existing.getNextRunDate()).isEqualTo(LocalDate.now().plusDays(1));
    }

    @Test
    void skipNext_whenExceedsEndDate_throws() {
        RecurringTransaction existing = existing(LocalDate.now(), LocalDate.now(), true);
        when(authenticationService.getUserByContext()).thenReturn(user);
        when(recurringTransactionRepository.findByIdAndUserIdAndIsDeletedFalse("schedule-1", "user-1"))
                .thenReturn(Optional.of(existing));

        AppException ex = assertThrows(AppException.class, () -> service.skipNext("schedule-1"));

        assertThat(ex.getErrorCode()).isEqualTo(ErrorCode.RECURRING_SKIP_EXCEEDS_END);
        verify(recurringTransactionRepository, never()).save(any());
    }

    @Test
    void skipNext_whenInactive_throws() {
        RecurringTransaction existing = existing(LocalDate.now(), null, false);
        when(authenticationService.getUserByContext()).thenReturn(user);
        when(recurringTransactionRepository.findByIdAndUserIdAndIsDeletedFalse("schedule-1", "user-1"))
                .thenReturn(Optional.of(existing));

        AppException ex = assertThrows(AppException.class, () -> service.skipNext("schedule-1"));

        assertThat(ex.getErrorCode()).isEqualTo(ErrorCode.RECURRING_INACTIVE);
        verify(recurringTransactionRepository, never()).save(any());
    }
}
