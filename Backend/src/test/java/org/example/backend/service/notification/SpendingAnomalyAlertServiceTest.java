package org.example.backend.service.notification;

import org.example.backend.entity.User.User;
import org.example.backend.entity.analytics.SpendingAnomalyDispatch;
import org.example.backend.enums.NotificationType;
import org.example.backend.repository.analytics.SpendingAnomalyDispatchRepository;
import org.example.backend.repository.auth.UserRepository;
import org.example.backend.service.analytics.SpendingAnomalyService.Anomaly;
import org.example.backend.service.analytics.SpendingAnomalyService.Report;
import org.junit.jupiter.api.Test;

import java.time.LocalDate;
import java.util.HashSet;
import java.util.List;
import java.util.Optional;

import static java.math.BigDecimal.valueOf;
import static org.mockito.Mockito.*;

class SpendingAnomalyAlertServiceTest {
    @Test
    void retriesSkipPreviouslySentCategoryAndNextMonthCanSendAgain() {
        var users = mock(UserRepository.class);
        var dispatches = mock(SpendingAnomalyDispatchRepository.class);
        var notifications = mock(NotificationPushService.class);
        var service = new SpendingAnomalyAlertService(users, dispatches, notifications);
        var user = User.builder().id("user").build();
        when(users.lockActiveUserForNotification("user")).thenReturn(Optional.of(user));

        var keys = new HashSet<String>();
        when(dispatches.existsById(anyString())).thenAnswer(call -> keys.contains(call.getArgument(0)));
        when(dispatches.save(any(SpendingAnomalyDispatch.class))).thenAnswer(call -> {
            var dispatch = call.getArgument(0, SpendingAnomalyDispatch.class);
            keys.add(dispatch.getDispatchKey());
            return dispatch;
        });

        var anomaly = new Anomaly("food", "Ăn uống", valueOf(2_840_000), valueOf(2_000_000),
                valueOf(840_000), valueOf(42), 2);
        var december = new Report(LocalDate.of(2026, 12, 13), 1, List.of(anomaly), List.of());
        service.send("user", december);
        service.send("user", december);
        verify(notifications).notifyAfterCommit(eq(user), eq("Chi tiêu tăng bất thường"),
                contains("42%"), eq(NotificationType.AI_SPENDING_ANOMALY),
                eq("/ai-assistant"), contains("13/12/2026"));

        var january = new Report(LocalDate.of(2027, 1, 13), 1, List.of(anomaly), List.of());
        service.send("user", january);
        verify(notifications).notifyAfterCommit(eq(user), eq("Chi tiêu tăng bất thường"),
                contains("42%"), eq(NotificationType.AI_SPENDING_ANOMALY),
                eq("/ai-assistant"), contains("13/01/2027"));
        verifyNoMoreInteractions(notifications);
    }
}
