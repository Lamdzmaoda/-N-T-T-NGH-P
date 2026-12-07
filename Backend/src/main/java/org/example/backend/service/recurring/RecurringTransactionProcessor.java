package org.example.backend.service.recurring;

import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import lombok.extern.slf4j.Slf4j;
import org.example.backend.entity.Category;
import org.example.backend.entity.User.User;
import org.example.backend.entity.Wallet;
import org.example.backend.entity.recurring.RecurringTransaction;
import org.example.backend.enums.NotificationType;
import org.example.backend.enums.RecurringFrequency;
import org.example.backend.enums.TransactionType;
import org.example.backend.repository.categories.CategoryRepository;
import org.example.backend.repository.recurring.RecurringTransactionRepository;
import org.example.backend.repository.wallet.WalletRepository;
import org.example.backend.service.notification.NotificationPushService;
import org.example.backend.service.transaction.TransactionService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.text.NumberFormat;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.Locale;

@Slf4j
@Service
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class RecurringTransactionProcessor {

    static final int MAX_CATCH_UP_RUNS = 31;
    static final DateTimeFormatter DATE_FORMAT = DateTimeFormatter.ofPattern("dd/MM/yyyy");

    RecurringTransactionRepository recurringTransactionRepository;
    WalletRepository walletRepository;
    CategoryRepository categoryRepository;
    TransactionService transactionService;
    NotificationPushService notificationPushService;
    static final NumberFormat VN_FORMAT = NumberFormat.getInstance(new Locale("vi", "VN"));

    @Transactional
    public void processOne(String scheduleId) {
        RecurringTransaction schedule = recurringTransactionRepository.findById(scheduleId).orElse(null);
        if (schedule == null
                || Boolean.TRUE.equals(schedule.getIsDeleted())
                || Boolean.FALSE.equals(schedule.getIsActive())) {
            return;
        }

        User user = schedule.getUser();
        boolean isTransfer = schedule.getType() == TransactionType.TRANSFER;
        Wallet wallet = walletRepository
                .findByIdAndUserIdAndIsActiveTrue(schedule.getWallet().getId(), user.getId())
                .orElse(null);
        Wallet destinationWallet = null;
        Category category = null;
        if (isTransfer) {
            destinationWallet = schedule.getDestinationWallet() == null ? null
                    : walletRepository.findByIdAndUserIdAndIsActiveTrue(
                    schedule.getDestinationWallet().getId(), user.getId()).orElse(null);
        } else {
            category = categoryRepository.findById(schedule.getCategory().getId()).orElse(null);
        }

        if (wallet == null || (isTransfer ? destinationWallet == null : category == null)) {
            schedule.setIsActive(false);
            recurringTransactionRepository.save(schedule);
            String missing = isTransfer ? "ví nguồn hoặc ví đích" : "ví hoặc danh mục";
            notificationPushService.notify(user, "Lịch giao dịch định kỳ đã tạm dừng",
                    String.format("Không tìm thấy %s của lịch \"%s\".", missing, displayName(schedule)),
                    NotificationType.SYSTEM, "/recurring-transactions");
            return;
        }

        LocalDate today = LocalDate.now();
        LocalDate endDate = schedule.getEndDate();
        LocalDate runDate = schedule.getNextRunDate();
        int generated = 0;
        int failed = 0;
        LocalDate firstGenerated = null, lastGenerated = null;
        LocalDate firstSkipped = null, lastSkipped = null;
        String lastError = null;

        while (!runDate.isAfter(today)
                && generated + failed < MAX_CATCH_UP_RUNS
                && (endDate == null || !runDate.isAfter(endDate))) {
            LocalDateTime runAt = runDate.atTime(8, 0);
            if (transactionService.isRecurringRunGenerated(schedule.getId(), runAt)) {
                // Kỳ đã sinh ở lần chạy trước (vd: crash trước khi lưu nextRunDate) -> chỉ tiến lịch
                log.info("Kỳ {} của lịch {} đã tồn tại, bỏ qua sinh trùng", runDate, schedule.getId());
                schedule.setLastRunDate(runDate);
                runDate = advance(runDate, schedule.getFrequency());
                continue;
            }
            try {
                if (isTransfer) {
                    transactionService.createGeneratedTransfer(
                            user, wallet, destinationWallet, schedule.getAmount(),
                            displayName(schedule), runDate.atTime(8, 0), schedule);
                } else {
                    transactionService.createGeneratedTransaction(
                            user, wallet, category, schedule.getType(), schedule.getAmount(),
                            displayName(schedule), runDate.atTime(8, 0), schedule);
                }
                schedule.setLastRunDate(runDate);
                if (firstGenerated == null) firstGenerated = runDate;
                lastGenerated = runDate;
                generated++;
            } catch (RuntimeException ex) {
                log.warn("Bỏ qua kỳ {} của lịch {}: {}", runDate, schedule.getId(), ex.getMessage());
                if (firstSkipped == null) firstSkipped = runDate;
                lastSkipped = runDate;
                lastError = ex.getMessage();
                failed++;
            }
            runDate = advance(runDate, schedule.getFrequency());
        }

        boolean ended = endDate != null && runDate.isAfter(endDate);
        if (ended) {
            schedule.setIsActive(false);
        }
        schedule.setNextRunDate(runDate);
        recurringTransactionRepository.save(schedule);

        if (generated > 0) {
            BigDecimal total = schedule.getAmount().multiply(BigDecimal.valueOf(generated));
            String range = generated == 1
                    ? firstGenerated.format(DATE_FORMAT)
                    : firstGenerated.format(DATE_FORMAT) + " – " + lastGenerated.format(DATE_FORMAT);
            notificationPushService.notify(user, "Đã tạo giao dịch định kỳ",
                    String.format("Lịch \"%s\": đã tạo %d giao dịch (%s), tổng %s ₫ %s%s%s.",
                            displayName(schedule), generated, range, VN_FORMAT.format(total),
                            isTransfer
                                    ? String.format("từ ví \"%s\" sang ví \"%s\"", wallet.getName(), destinationWallet.getName())
                                    : String.format("từ ví \"%s\"", wallet.getName()),
                            failed > 0 ? String.format(", bỏ qua %d kỳ", failed) : "",
                            ended ? ", lịch đã kết thúc" : ""),
                    NotificationType.RECURRING_EXECUTED, "/transactions");
        } else if (ended) {
            notificationPushService.notify(user, "Lịch giao dịch định kỳ đã kết thúc",
                    String.format("Lịch \"%s\" đã hết hạn vào ngày %s.",
                            displayName(schedule), endDate.format(DATE_FORMAT)),
                    NotificationType.SYSTEM, "/recurring-transactions");
        }
        if (failed > 0) {
            notificationPushService.notify(user, "Giao dịch định kỳ bị bỏ qua",
                    String.format("Lịch \"%s\": bỏ qua %d kỳ (%s – %s). Lý do: %s",
                            displayName(schedule), failed,
                            firstSkipped.format(DATE_FORMAT), lastSkipped.format(DATE_FORMAT), lastError),
                    NotificationType.SYSTEM, "/recurring-transactions");
        }
        if (generated > 0) {
            log.info("Đã tạo {} giao dịch từ lịch {} của user {}", generated, schedule.getId(), user.getUsername());
        }
    }

    private LocalDate advance(LocalDate date, RecurringFrequency frequency) {
        return switch (frequency) {
            case DAILY -> date.plusDays(1);
            case WEEKLY -> date.plusWeeks(1);
            case BIWEEKLY -> date.plusWeeks(2);
            case MONTHLY -> date.plusMonths(1);
            case QUARTERLY -> date.plusMonths(3);
            case YEARLY -> date.plusYears(1);
        };
    }

    private String displayName(RecurringTransaction schedule) {
        return schedule.getNote() != null && !schedule.getNote().isBlank()
                ? schedule.getNote()
                : "Giao dịch định kỳ";
    }
}