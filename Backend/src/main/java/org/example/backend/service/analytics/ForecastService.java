package org.example.backend.service.analytics;

import lombok.RequiredArgsConstructor;
import org.example.backend.dto.request.analytics.ForecastRequest;
import org.example.backend.dto.response.analytics.ForecastResponse;
import org.example.backend.dto.response.analytics.ForecastResponse.*;
import org.example.backend.entity.Wallet;
import org.example.backend.entity.debt.DebtLoan;
import org.example.backend.service.debt.DebtInstallmentSchedule;
import org.example.backend.entity.recurring.RecurringTransaction;
import org.example.backend.enums.*;
import org.example.backend.exception.AppException;
import org.example.backend.exception.ErrorCode;
import org.example.backend.repository.debt.DebtLoanRepository;
import org.example.backend.repository.receivable.DebtReceivableRepository;
import org.example.backend.repository.recurring.RecurringTransactionRepository;
import org.example.backend.repository.saving.SavingGoalRepository;
import org.example.backend.repository.transaction.TransactionRepository;
import org.example.backend.repository.wallet.WalletRepository;
import org.example.backend.service.auth.AuthenticationService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.text.NumberFormat;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.temporal.ChronoUnit;
import java.util.*;

import static java.math.BigDecimal.ZERO;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class ForecastService {
    private final AuthenticationService auth;
    private final WalletRepository wallets;
    private final TransactionRepository transactions;
    private final RecurringTransactionRepository schedules;
    private final DebtLoanRepository debts;
    private final DebtReceivableRepository receivables;
    private final SavingGoalRepository goals;

    public ForecastResponse project(ForecastRequest options) {
        var userId = auth.getUserByContext().getId();
        return project(userId, LocalDate.now(ZoneId.of("Asia/Ho_Chi_Minh")), options);
    }

    public ForecastResponse project(String userId, LocalDate start, ForecastRequest options) {
        if (!Set.of(7, 30, 90).contains(options.getDays())) throw new AppException(ErrorCode.FORECAST_INVALID);
        var end = start.plusDays(options.getDays() - 1L);
        if (options.getExpense() != null && (options.getExpense().date().isBefore(start)
                || options.getExpense().date().isAfter(end))) throw new AppException(ErrorCode.FORECAST_INVALID);

        var notices = new ArrayList<String>();
        var events = new TreeMap<LocalDate, List<Entry>>();
        var active = new HashSet<String>();
        var liquid = new HashSet<String>();
        var opening = ZERO;
        for (var wallet : wallets.findByUserIdAndIsActiveTrue(userId)) {
            active.add(wallet.getId());
            if (Boolean.TRUE.equals(wallet.getIncludeInTotal()) && wallet.getType() != WalletType.CREDIT
                    && wallet.getType() != WalletType.SAVING) {
                liquid.add(wallet.getId());
                opening = opening.add(wallet.getBalance());
            }
        }
        if (liquid.isEmpty()) notices.add("Chưa có ví khả dụng được tính vào tổng số dư.");

        var history = new TreeMap<LocalDate, BigDecimal>();
        var historyStart = start.withDayOfMonth(1).minusMonths(3);
        if (!liquid.isEmpty()) {
            for (var row : transactions.dailyOutflows(userId, liquid, historyStart.atStartOfDay(), start.atStartOfDay())) {
                history.put(row.getDayOfSpend(), row.getTotal());
            }
        }
        LocalDate first = history.isEmpty() ? start : history.firstKey();
        // An earlier expense confirms that all three complete months are observable.
        if (first.isAfter(historyStart) && !history.isEmpty()) {
            var earliest = transactions.firstLivingExpense(userId, liquid);
            if (earliest != null && earliest.toLocalDate().isBefore(first)) {
                first = earliest.toLocalDate().isBefore(historyStart) ? historyStart : earliest.toLocalDate();
            }
        }
        var livingHistory = ForecastCalculator.history(start, first, history);

        var deposits = new HashMap<String, Map<LocalDate, BigDecimal>>();
        for (var schedule : schedules.findByUserIdAndIsDeletedFalseOrderByCreatedAtDesc(userId)) {
            if (!Boolean.TRUE.equals(schedule.getIsActive())) continue;
            var source = schedule.getWallet().getId();
            var destination = schedule.getDestinationWallet();
            if (!active.contains(source) || (schedule.getType() == TransactionType.TRANSFER
                    && (destination == null || !active.contains(destination.getId())))) continue;
            int direction = direction(schedule, liquid);
            if (direction == 0) continue;
            var date = schedule.getNextRunDate();
            if (date.isBefore(start)) notices.add("Lịch “" + label(schedule) + "” có kỳ cũ chưa xử lý. Chỉ dự báo từ hôm nay.");
            for (; !date.isAfter(end) && (schedule.getEndDate() == null || !date.isAfter(schedule.getEndDate()));
                 date = schedule.getFrequency().next(date)) {
                if (date.isBefore(start) || (schedule.getLastRunDate() != null && !date.isAfter(schedule.getLastRunDate()))) continue;
                add(events, date, "RECURRING", label(schedule), schedule.getAmount().multiply(BigDecimal.valueOf(direction)));
                if (direction < 0 && schedule.getType() == TransactionType.TRANSFER && destination.getType() == WalletType.SAVING) {
                    deposits.computeIfAbsent(destination.getId(), ignored -> new TreeMap<>())
                            .merge(date, schedule.getAmount(), BigDecimal::add);
                }
            }
        }

        var loans = new ArrayList<Loan>();
        for (var debt : debts.findByUserIdAndIsActiveTrueOrderByCreatedAtDesc(userId)) {
            if (debt.getStatus() == DebtLoanStatus.PAID || debt.getRemainingAmount().signum() <= 0) continue;
            var due = debt.getDueDate();
            boolean payoffInPeriod = due != null && !due.isBefore(start) && !due.isAfter(end);
            if (due == null || !due.isAfter(end)) {
                var credit = debt.getType() == DebtLoanType.CREDIT_LINE;
                loans.add(new Loan(debt.getId(), debt.getName(), due, debt.getRemainingAmount(), credit));
            }
            if (payoffInPeriod && options.getLoanIds().contains(debt.getId())) {
                add(events, due, "LOAN", debt.getName(), debt.getRemainingAmount().negate());
                if (debt.getNextPaymentDate() != null && debt.getMonthlyPayment() != null) {
                    notices.add(debt.getName() + " đang mô phỏng tất toán toàn bộ dư nợ hiện tại; bỏ các kỳ trả riêng của khoản này.");
                }
            } else {
                addLoanInstallments(debt, start, end, events, notices);
                if (payoffInPeriod) {
                    notices.add(debt.getName() + " đến hạn tất toán trong kỳ. Dư nợ tất toán chỉ được tính khi bạn chọn mô phỏng.");
                }
            }
        }
        if (options.isReceivables()) {
            for (var item : receivables.findByUserIdAndIsActiveTrueOrderByCreatedAtDesc(userId)) {
                if (item.getStatus() == ReceivableStatus.PAID || item.getRemainingAmount().signum() <= 0) continue;
                if (item.getDueDate() == null || item.getDueDate().isBefore(start)) {
                    notices.add(item.getName() + " chưa có hạn thu trong tương lai. Chưa cộng vào dự báo.");
                } else if (!item.getDueDate().isAfter(end)) {
                    add(events, item.getDueDate(), "RECEIVABLE", item.getName(), item.getRemainingAmount());
                }
            }
        }
        var savings = new TreeMap<LocalDate, BigDecimal>();
        if (options.isSavings()) {
            for (var goal : goals.findByUserIdAndIsDeletedFalseOrderByCreatedAtDesc(userId)) {
                if (goal.getStatus() != SavingGoalStatus.IN_PROGRESS || !active.contains(goal.getWallet().getId())) continue;
                var target = goal.getTargetDate();
                if (target == null || target.isBefore(start)) {
                    notices.add("Chưa phân bổ cho “" + goal.getName() + "” vì thiếu hạn hợp lệ.");
                    continue;
                }
                var pending = goal.getTargetAmount().subtract(goal.getWallet().getBalance());
                long duration = ChronoUnit.DAYS.between(start, target) + 1;
                int count = (int) Math.min(duration, options.getDays());
                var scheduled = deposits.getOrDefault(goal.getWallet().getId(), Map.of()).entrySet().stream()
                        .filter(entry -> !entry.getKey().isAfter(target)).map(Map.Entry::getValue)
                        .reduce(ZERO, BigDecimal::add);
                // Deduct only the part of this horizon's target not already transferred by a schedule.
                var missing = pending.multiply(BigDecimal.valueOf(count)).divide(BigDecimal.valueOf(duration), 0, RoundingMode.CEILING)
                        .subtract(scheduled).max(ZERO);
                BigDecimal allocated = ZERO;
                for (int i = 1; i <= count; i++) {
                    var cumulative = missing.multiply(BigDecimal.valueOf(i)).divide(BigDecimal.valueOf(count), 0, RoundingMode.DOWN);
                    savings.merge(start.plusDays(i - 1L), cumulative.subtract(allocated), BigDecimal::add);
                    allocated = cumulative;
                }
            }
        }
        return ForecastCalculator.calculate(start, options, opening, events, savings, livingHistory, loans, notices);
    }

    private static void addLoanInstallments(DebtLoan debt, LocalDate start, LocalDate end,
                                            TreeMap<LocalDate, List<Entry>> events, List<String> notices) {
        var first = debt.getNextPaymentDate();
        var payment = debt.getMonthlyPayment();
        var maturity = debt.getDueDate();
        if (first == null || payment == null || payment.signum() <= 0) {
            if (maturity != null && maturity.isBefore(start)) {
                notices.add(debt.getName() + " đã quá hạn tất toán. Chưa tính vào dự báo vì chưa có lịch trả cập nhật.");
                return;
            }
            notices.add(debt.getName() + " chưa đủ ngày trả kỳ tiếp theo hoặc số tiền trả mỗi tháng. Chưa tính các kỳ trả.");
            return;
        }
        var remaining = DebtInstallmentSchedule.currentRemaining(debt);
        if (first.isBefore(start) && remaining != null && remaining.signum() > 0) {
            var amount = NumberFormat.getNumberInstance(Locale.forLanguageTag("vi-VN")).format(remaining);
            notices.add(debt.getName() + " có ngày trả kỳ tiếp theo đã qua (" + first + "), còn " + amount
                    + " ₫. Phần quá hạn chưa cộng vào dòng tiền trong kỳ.");
        }
        for (var installment : DebtInstallmentSchedule.between(debt, start, end)) {
            add(events, installment.date(), "LOAN", debt.getName() + " · Kỳ trả tháng", installment.amount().negate());
        }
    }

    private static int direction(RecurringTransaction row, Set<String> liquid) {
        int from = liquid.contains(row.getWallet().getId()) ? 1 : 0;
        return switch (row.getType()) {
            case INCOME -> from;
            case EXPENSE -> -from;
            case TRANSFER -> (liquid.contains(row.getDestinationWallet().getId()) ? 1 : 0) - from;
        };
    }

    private static String label(RecurringTransaction row) {
        if (row.getNote() != null && !row.getNote().isBlank()) return row.getNote();
        if (row.getCategory() != null) return row.getCategory().getName();
        return row.getType() == TransactionType.TRANSFER ? "Chuyển ví định kỳ" : "Giao dịch định kỳ";
    }

    private static void add(Map<LocalDate, List<Entry>> events, LocalDate date,
                            String kind, String name, BigDecimal amount) {
        events.computeIfAbsent(date, ignored -> new ArrayList<>()).add(new Entry(kind, name, amount));
    }
}
