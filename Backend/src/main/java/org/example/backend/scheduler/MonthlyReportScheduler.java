package org.example.backend.scheduler;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.example.backend.repository.transaction.TransactionRepository;
import org.example.backend.service.analytics.MonthlyReportService;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.time.YearMonth;
import java.time.ZoneId;

@Slf4j
@Component
@RequiredArgsConstructor
public class MonthlyReportScheduler {
    private static final String ZONE = "Asia/Ho_Chi_Minh";

    private final TransactionRepository transactions;
    private final MonthlyReportService reports;

    @Scheduled(cron = "0 30 8 * * *", zone = ZONE)
    public void summarizePreviousMonth() {
        var month = YearMonth.now(ZoneId.of(ZONE)).minusMonths(1);
        var users = transactions.findUsersAwaitingMonthlyReport(
                month.atDay(1).atStartOfDay(), month.plusMonths(1).atDay(1).atStartOfDay(), month.toString());
        for (String userId : users) {
            try {
                reports.publish(userId, month);
            } catch (RuntimeException error) {
                log.error("Could not publish monthly report {} for user {}", month, userId, error);
            }
        }
    }
}
