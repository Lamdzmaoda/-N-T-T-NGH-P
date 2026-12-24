package org.example.backend.service.recurring;

import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import lombok.extern.slf4j.Slf4j;
import org.example.backend.dto.request.recurring.RecurringTransactionRequest;
import org.example.backend.dto.response.recurring.RecurringTransactionResponse;
import org.example.backend.entity.Category;
import org.example.backend.entity.Wallet;
import org.example.backend.entity.recurring.RecurringTransaction;
import org.example.backend.enums.NotificationType;
import org.example.backend.enums.RecurringFrequency;
import org.example.backend.enums.TransactionType;
import org.example.backend.exception.AppException;
import org.example.backend.exception.ErrorCode;
import org.example.backend.mapper.recurring.RecurringTransactionMapper;
import org.example.backend.repository.categories.CategoryRepository;
import org.example.backend.repository.notification.NotificationRepository;
import org.example.backend.repository.recurring.RecurringTransactionRepository;
import org.example.backend.repository.wallet.WalletRepository;
import org.example.backend.service.auth.AuthenticationService;
import org.example.backend.service.notification.NotificationPushService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.text.NumberFormat;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Locale;

@Service
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
@Slf4j
public class RecurringTransactionService {

    RecurringTransactionRepository recurringTransactionRepository;
    WalletRepository walletRepository;
    CategoryRepository categoryRepository;
    AuthenticationService authenticationService;
    RecurringTransactionProcessor recurringTransactionProcessor;
    RecurringTransactionMapper recurringTransactionMapper;
    NotificationRepository notificationRepository;
    NotificationPushService notificationPushService;
    private static final int MAX_REMINDER_DAYS = 30;
    private static final DateTimeFormatter DATE_FORMAT = DateTimeFormatter.ofPattern("dd/MM/yyyy");
    private static final NumberFormat VN_FORMAT = NumberFormat.getInstance(new Locale("vi", "VN"));

    @Transactional
    public RecurringTransactionResponse create(RecurringTransactionRequest request) {
        var user = authenticationService.getUserByContext();
        ScheduleParties parties = resolveParties(request, user.getId());

        LocalDate startDate = request.getStartDate() != null ? request.getStartDate() : LocalDate.now();
        validateDateRange(startDate, request.getEndDate());
        validateStartDateNotInPast(startDate);

        RecurringTransaction schedule = RecurringTransaction.builder()
                .user(user)
                .wallet(parties.wallet())
                .destinationWallet(parties.destinationWallet())
                .category(parties.category())
                .type(request.getType())
                .amount(request.getAmount())
                .note(request.getNote())
                .frequency(request.getFrequency())
                .reminderDaysBefore(request.getReminderDaysBefore())
                .startDate(startDate)
                .nextRunDate(startDate)
                .endDate(request.getEndDate())
                .isActive(true)
                .isDeleted(false)
                .build();
        return recurringTransactionMapper.toResponse(recurringTransactionRepository.save(schedule));
    }

    @Transactional(readOnly = true)
    public List<RecurringTransactionResponse> getMySchedules() {
        var user = authenticationService.getUserByContext();
        return recurringTransactionRepository
                .findByUserIdAndIsDeletedFalseOrderByCreatedAtDesc(user.getId())
                .stream()
                .map(recurringTransactionMapper::toResponse)
                .toList();
    }

    @Transactional
    public RecurringTransactionResponse update(String id, RecurringTransactionRequest request) {
        var user = authenticationService.getUserByContext();
        RecurringTransaction schedule = recurringTransactionRepository
                .findByIdAndUserIdAndIsDeletedFalse(id, user.getId())
                .orElseThrow(() -> new AppException(ErrorCode.RECURRING_TRANSACTION_NOT_FOUND));

        ScheduleParties parties = resolveParties(request, user.getId());
        LocalDate effectiveStart = request.getStartDate() != null ? request.getStartDate() : schedule.getStartDate();
        validateDateRange(effectiveStart, request.getEndDate());

        schedule.setWallet(parties.wallet());
        schedule.setDestinationWallet(parties.destinationWallet());
        schedule.setCategory(parties.category());
        schedule.setType(request.getType());
        schedule.setAmount(request.getAmount());
        schedule.setNote(request.getNote());
        schedule.setFrequency(request.getFrequency());
        schedule.setReminderDaysBefore(request.getReminderDaysBefore());
        schedule.setEndDate(request.getEndDate());
        if (request.getStartDate() != null) {
            schedule.setStartDate(request.getStartDate());
            // Chỉ cho nextRunDate tiến về trước, không bao giờ lùi để tránh sinh trùng kỳ đã chạy
            LocalDate today = LocalDate.now();
            LocalDate desiredNext = request.getStartDate().isBefore(today) ? today : request.getStartDate();
            if (desiredNext.isAfter(schedule.getNextRunDate())) {
                schedule.setNextRunDate(desiredNext);
            }
        }
        return recurringTransactionMapper.toResponse(recurringTransactionRepository.save(schedule));
    }

    @Transactional
    public void delete(String id) {
        var user = authenticationService.getUserByContext();
        RecurringTransaction schedule = recurringTransactionRepository
                .findByIdAndUserIdAndIsDeletedFalse(id, user.getId())
                .orElseThrow(() -> new AppException(ErrorCode.RECURRING_TRANSACTION_NOT_FOUND));
        schedule.setIsDeleted(true);
        schedule.setIsActive(false);
        recurringTransactionRepository.save(schedule);
    }

    @Transactional(readOnly = true)
    public List<RecurringTransactionResponse> getTrash() {
        var user = authenticationService.getUserByContext();
        return recurringTransactionRepository.findByUserIdAndIsDeletedTrueOrderByCreatedAtDesc(user.getId())
                .stream()
                .map(recurringTransactionMapper::toResponse)
                .toList();
    }

    @Transactional
    public RecurringTransactionResponse restore(String id) {
        var user = authenticationService.getUserByContext();
        RecurringTransaction schedule = recurringTransactionRepository
                .findByIdAndUserIdAndIsDeletedTrue(id, user.getId())
                .orElseThrow(() -> new AppException(ErrorCode.RECURRING_TRANSACTION_NOT_FOUND));
        schedule.setIsDeleted(false);
        schedule.setIsActive(false);
        return recurringTransactionMapper.toResponse(recurringTransactionRepository.save(schedule));
    }

    @Transactional
    public void permanentDelete(String id) {
        var user = authenticationService.getUserByContext();
        RecurringTransaction schedule = recurringTransactionRepository
                .findByIdAndUserIdAndIsDeletedTrue(id, user.getId())
                .orElseThrow(() -> new AppException(ErrorCode.RECURRING_TRANSACTION_NOT_FOUND));
        recurringTransactionRepository.delete(schedule);
    }

    @Transactional
    public RecurringTransactionResponse toggle(String id) {
        var user = authenticationService.getUserByContext();
        RecurringTransaction schedule = recurringTransactionRepository
                .findByIdAndUserIdAndIsDeletedFalse(id, user.getId())
                .orElseThrow(() -> new AppException(ErrorCode.RECURRING_TRANSACTION_NOT_FOUND));

        boolean activating = Boolean.FALSE.equals(schedule.getIsActive());
        if (activating && schedule.getEndDate() != null
                && schedule.getEndDate().isBefore(LocalDate.now())) {
            throw new AppException(ErrorCode.RECURRING_ALREADY_ENDED);
        }
        schedule.setIsActive(activating);
        // Bật lại sau thời gian dài thì bắt đầu từ hôm nay, không dồn các kỳ cũ
        if (activating) {
            LocalDate today = LocalDate.now();
            if (schedule.getNextRunDate().isBefore(today)) {
                schedule.setNextRunDate(today);
            }
        }
        return recurringTransactionMapper.toResponse(recurringTransactionRepository.save(schedule));
    }
    @Transactional
    public RecurringTransactionResponse skipNext(String id) {
        var user = authenticationService.getUserByContext();
        RecurringTransaction schedule = recurringTransactionRepository
                .findByIdAndUserIdAndIsDeletedFalse(id, user.getId())
                .orElseThrow(() -> new AppException(ErrorCode.RECURRING_TRANSACTION_NOT_FOUND));

        if (Boolean.FALSE.equals(schedule.getIsActive())) {
            throw new AppException(ErrorCode.RECURRING_INACTIVE);
        }

        // Kỳ "sắp tới gần nhất" = max(nextRunDate, hôm nay) để chắc chắn bỏ qua đúng kỳ sắp diễn ra
        LocalDate today = LocalDate.now();
        LocalDate base = schedule.getNextRunDate().isBefore(today) ? today : schedule.getNextRunDate();
        LocalDate newNext = advance(base, schedule.getFrequency());

        if (schedule.getEndDate() != null && newNext.isAfter(schedule.getEndDate())) {
            throw new AppException(ErrorCode.RECURRING_SKIP_EXCEEDS_END);
        }

        schedule.setNextRunDate(newNext);
        return recurringTransactionMapper.toResponse(recurringTransactionRepository.save(schedule));
    }

    /**
     * Scheduler gọi mỗi ngày: lấy danh sách lịch đến hạn rồi xử lý từng lịch
     * trong transaction riêng (RecurringTransactionProcessor) để 1 lịch lỗi không kéo cả mẻ.
     */
    public void processDueTransactions() {
        LocalDate today = LocalDate.now();
        List<String> dueIds = recurringTransactionRepository
                .findByIsActiveTrueAndIsDeletedFalseAndNextRunDateLessThanEqualOrderByNextRunDateAsc(today)
                .stream()
                .map(RecurringTransaction::getId)
                .toList();
        if (dueIds.isEmpty()) {
            return;
        }
        log.info("Bắt đầu xử lý {} giao dịch định kỳ đến hạn", dueIds.size());
        for (String id : dueIds) {
            try {
                recurringTransactionProcessor.processOne(id);
            } catch (Exception ex) {
                log.error("Lỗi khi xử lý giao dịch định kỳ {}", id, ex);
            }
        }
    }
    public void sendUpcomingReminders() {
        LocalDate today = LocalDate.now();
        List<RecurringTransaction> candidates = recurringTransactionRepository
                .findForUpcomingReminder(today, today.plusDays(MAX_REMINDER_DAYS));
        if (candidates.isEmpty()) {
            return;
        }
        LocalDateTime startOfDay = today.atStartOfDay();
        LocalDateTime endOfDay = startOfDay.plusDays(1);

        for (RecurringTransaction schedule : candidates) {
            if (schedule.getNextRunDate().isAfter(today.plusDays(schedule.getReminderDaysBefore()))) {
                continue;
            }
            if (schedule.getEndDate() != null
                    && schedule.getNextRunDate().isAfter(schedule.getEndDate())) {
                continue;
            }
            String title = "Kỳ định kỳ \"" + displayName(schedule) + "\" sắp đến hạn";
            boolean alreadySent = notificationRepository.existsByUserIdAndTypeAndTitleAndCreatedAtBetween(
                    schedule.getUser().getId(), NotificationType.RECURRING_DUE_SOON, title, startOfDay, endOfDay);
            if (alreadySent) {
                continue;
            }
            long daysLeft = ChronoUnit.DAYS.between(today, schedule.getNextRunDate());
            boolean isTransfer = schedule.getType() == TransactionType.TRANSFER;
            String action = isTransfer ? "chuyển" : "trừ";
            String walletLabel = isTransfer
                    ? String.format("từ ví \"%s\" sang ví \"%s\"",
                    schedule.getWallet().getName(), schedule.getDestinationWallet().getName())
                    : String.format("từ ví \"%s\"", schedule.getWallet().getName());
            String message = String.format(
                    "Lịch \"%s\" sẽ %s %s ₫ %s vào ngày %s (còn %d ngày). Hãy đảm bảo ví đủ số dư.",
                    displayName(schedule), action, VN_FORMAT.format(schedule.getAmount()),
                    walletLabel, schedule.getNextRunDate().format(DATE_FORMAT), daysLeft);
            notificationPushService.notify(schedule.getUser(), title, message,
                    NotificationType.RECURRING_DUE_SOON, "/recurring-transactions");
        }
        log.info("[Scheduler] Đã kiểm tra {} lịch định kỳ sắp đến hạn", candidates.size());
    }
    private String displayName(RecurringTransaction schedule) {
        return schedule.getNote() != null && !schedule.getNote().isBlank()
                ? schedule.getNote() : "Giao dịch định kỳ";
    }

    private record ScheduleParties(Wallet wallet, Wallet destinationWallet, Category category) {
    }

    /**
     * Xác định ví nguồn / ví đích / danh mục theo loại giao dịch:
     * - EXPENSE/INCOME: bắt buộc category, không có ví đích
     * - TRANSFER: bắt buộc ví đích khác ví nguồn, không có category
     */
    private ScheduleParties resolveParties(RecurringTransactionRequest request, String userId) {
        Wallet wallet = walletRepository.findByIdAndUserIdAndIsActiveTrue(request.getWalletId(), userId)
                .orElseThrow(() -> new AppException(ErrorCode.WALLET_NOT_FOUND));

        if (request.getType() == TransactionType.TRANSFER) {
            if (request.getDestinationWalletId() == null || request.getDestinationWalletId().isBlank()) {
                throw new AppException(ErrorCode.DESTINATION_WALLET_REQUIRED);
            }
            if (request.getDestinationWalletId().equals(request.getWalletId())) {
                throw new AppException(ErrorCode.SAME_WALLET_TRANSFER);
            }

            Wallet destinationWallet = walletRepository
                    .findByIdAndUserIdAndIsActiveTrue(request.getDestinationWalletId(), userId)
                    .orElseThrow(() -> new AppException(ErrorCode.WALLET_NOT_FOUND));

            wallet.requireNonCreditWallet();
            destinationWallet.requireNonCreditWallet();
            return new ScheduleParties(wallet, destinationWallet, null);
        }

        if (request.getType() == TransactionType.INCOME) {
            wallet.requireNonCreditWallet();
        }
        if (request.getCategoryId() == null || request.getCategoryId().isBlank()) {
            throw new AppException(ErrorCode.CATEGORY_REQUIRED);
        }

        Category category = categoryRepository.findById(request.getCategoryId())
                .orElseThrow(() -> new AppException(ErrorCode.CATEGORY_NOT_FOUND));

        return new ScheduleParties(wallet, null, category);
    }
    private void validateDateRange(LocalDate startDate, LocalDate endDate) {
        if (endDate != null && endDate.isBefore(startDate)) {
            throw new AppException(ErrorCode.RECURRING_INVALID_DATE_RANGE);
        }
    }
    private LocalDate advance(LocalDate date, RecurringFrequency frequency) {
        return frequency.next(date);
    }
    private void validateStartDateNotInPast(LocalDate startDate) {
        if (startDate.isBefore(LocalDate.now())) {
            throw new AppException(ErrorCode.RECURRING_START_DATE_IN_PAST);
        }
    }
}
