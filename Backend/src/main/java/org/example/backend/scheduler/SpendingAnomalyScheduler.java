package org.example.backend.scheduler;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.example.backend.repository.transaction.TransactionRepository;
import org.example.backend.service.analytics.SpendingAnomalyService;
import org.example.backend.service.notification.SpendingAnomalyAlertService;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.time.LocalDate;
import java.time.ZoneId;

@Slf4j
@Component
@RequiredArgsConstructor
public class SpendingAnomalyScheduler {

    private static final String ZONE = "Asia/Ho_Chi_Minh";

    private final TransactionRepository transactions;
    private final SpendingAnomalyService analysis;
    private final SpendingAnomalyAlertService alerts;

    @Scheduled(cron = "0 15 8 * * *", zone = ZONE)
    public void sendDailyAlerts() {
        LocalDate today = LocalDate.now(ZoneId.of(ZONE));
        LocalDate through = today.minusDays(1);

        for (String userId : transactions.findUsersWithExpensesForAnomalyCheck(
                through.withDayOfMonth(1).atStartOfDay(), today.atStartOfDay())) {
            try {
                alerts.send(userId, analysis.analyze(userId, through));
            } catch (RuntimeException ex) {
                log.error("Could not send spending anomaly alerts for user {}", userId, ex);
            }
        }
    }
}