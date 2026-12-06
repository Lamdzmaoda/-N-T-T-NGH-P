package org.example.backend.scheduler;

import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import lombok.extern.slf4j.Slf4j;
import org.example.backend.entity.debt.DebtLoan;
import org.example.backend.enums.NotificationType;
import org.example.backend.repository.debt.DebtLoanRepository;
import org.example.backend.repository.notification.NotificationRepository;
import org.example.backend.service.notification.NotificationPushService;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.text.NumberFormat;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Locale;

@Slf4j
@Component
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class DebtDueReminderScheduler {

    static final int REMIND_BEFORE_DAYS = 3;
    static final DateTimeFormatter DATE_FORMAT = DateTimeFormatter.ofPattern("dd/MM/yyyy");
    static final NumberFormat VN_FORMAT = NumberFormat.getInstance(new Locale("vi", "VN"));

    DebtLoanRepository debtLoanRepository;
    NotificationRepository notificationRepository;
    NotificationPushService notificationPushService;

    // 08:00 mỗi ngày (giờ Việt Nam)
    @Scheduled(cron = "0 0 8 * * *", zone = "Asia/Ho_Chi_Minh")
    public void remindUpcomingDebts() {
        LocalDate today = LocalDate.now();
        List<DebtLoan> dueLoans = debtLoanRepository.findDueForReminder(today, today.plusDays(REMIND_BEFORE_DAYS));
        if (dueLoans.isEmpty()) {
            return;
        }

        LocalDateTime startOfDay = today.atStartOfDay();
        LocalDateTime endOfDay = startOfDay.plusDays(1);

        for (DebtLoan loan : dueLoans) {
            if (loan.getRemainingAmount() == null || loan.getRemainingAmount().compareTo(BigDecimal.ZERO) <= 0) {
                continue;
            }

            String title = "Khoản vay \"" + loan.getName() + "\" sắp đến hạn";
            boolean alreadySent = notificationRepository.existsByUserIdAndTypeAndTitleAndCreatedAtBetween(
                    loan.getUser().getId(), NotificationType.DEBT_DUE_SOON, title, startOfDay, endOfDay);
            if (alreadySent) {
                continue;
            }

            long daysLeft = ChronoUnit.DAYS.between(today, loan.getDueDate());
            String when = daysLeft == 0 ? "hôm nay" : "còn " + daysLeft + " ngày";
            String message = String.format(
                    "Khoản vay %s tại %s còn %s ₫, đến hạn ngày %s (%s).",
                    loan.getName(), loan.getLenderName(),
                    VN_FORMAT.format(loan.getRemainingAmount()),
                    loan.getDueDate().format(DATE_FORMAT), when);

            notificationPushService.notify(loan.getUser(), title, message,
                    NotificationType.DEBT_DUE_SOON, "/savings");
        }
        log.info("[Scheduler] Đã kiểm tra {} khoản vay sắp đến hạn", dueLoans.size());
    }
}