package org.example.backend.scheduler;

import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import lombok.extern.slf4j.Slf4j;
import org.example.backend.service.recurring.RecurringTransactionService;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

@Slf4j
@Component
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class RecurringTransactionScheduler {

    RecurringTransactionService recurringTransactionService;

    // 00:05 mỗi ngày (giờ Việt Nam) — chạy sau khi ngày mới bắt đầu
    @Scheduled(cron = "0 5 0 * * *", zone = "Asia/Ho_Chi_Minh")
    public void runDailyRecurringTransactions() {
        log.info("[Scheduler] Quét giao dịch định kỳ đến hạn...");
        recurringTransactionService.processDueTransactions();
        recurringTransactionService.sendUpcomingReminders();
    }
}