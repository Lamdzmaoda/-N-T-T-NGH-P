package org.example.backend.service.transaction;

import lombok.RequiredArgsConstructor;
import org.example.backend.dto.response.transcation.FinancialCalendarResponse;
import org.example.backend.dto.response.transcation.FinancialCalendarResponse.*;
import org.example.backend.enums.*;
import org.example.backend.exception.AppException;
import org.example.backend.exception.ErrorCode;
import org.example.backend.repository.debt.DebtLoanRepository;
import org.example.backend.repository.receivable.DebtReceivableRepository;
import org.example.backend.repository.recurring.RecurringTransactionRepository;
import org.example.backend.repository.saving.SavingGoalRepository;
import org.example.backend.repository.transaction.TransactionRepository;
import org.example.backend.service.auth.AuthenticationService;
import org.example.backend.service.debt.DebtInstallmentSchedule;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.YearMonth;
import java.time.ZoneId;
import java.time.format.DateTimeParseException;
import java.util.*;

import static java.math.BigDecimal.ZERO;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class FinancialCalendarService {
    private final AuthenticationService auth;
    private final TransactionRepository transactions;
    private final RecurringTransactionRepository schedules;
    private final DebtLoanRepository loans;
    private final DebtReceivableRepository receivables;
    private final SavingGoalRepository goals;

    public FinancialCalendarResponse month(String month) {
        YearMonth period;
        try {
            period = YearMonth.parse(month);
        } catch (DateTimeParseException ex) {
            throw new AppException(ErrorCode.CALENDAR_MONTH_INVALID);
        }
        if (period.getYear() < 1000 || period.getYear() > 9998) {
            throw new AppException(ErrorCode.CALENDAR_MONTH_INVALID);
        }
        return build(auth.getUserByContext().getId(), period, LocalDate.now(ZoneId.of("Asia/Ho_Chi_Minh")));
    }

    FinancialCalendarResponse build(String userId, YearMonth period, LocalDate today) {
        var start = period.atDay(1);
        var end = period.plusMonths(1).atDay(1);
        var days = new LinkedHashMap<LocalDate, Bucket>();
        start.datesUntil(end).forEach(date -> days.put(date, new Bucket()));
        for (var total : transactions.calendarTotals(userId, start.atStartOfDay(), end.atStartOfDay())) {
            var day = days.get(total.getBookingDate());
            day.bookings += total.getBookings();
            switch (total.getKind()) {
                case INCOME -> day.income = total.getAmount();
                case EXPENSE -> day.expense = total.getAmount();
                case TRANSFER -> { /* A transfer is a booking, not personal income or expense. */ }
            }
        }
        var booked = new HashSet<Run>();
        for (var row : transactions.calendarRuns(userId, start.atStartOfDay(), end.atStartOfDay())) {
            booked.add(new Run(row.getScheduleId(), row.getRunAt().toLocalDate()));
        }
        for (var row : schedules.findCalendarSchedules(userId, start, end)) {
            var date = row.getNextRunDate();
            var until = row.getEndDate();
            String name = row.getNote() != null && !row.getNote().isBlank() ? row.getNote()
                    : row.getCategory() == null ? "Chuyển tiền định kỳ" : row.getCategory().getName();
            String detail = row.getWallet().getName();
            if (row.getDestinationWallet() != null) detail += " → " + row.getDestinationWallet().getName();
            if (date.isBefore(start)) {
                int interval = switch (row.getFrequency()) {
                    case DAILY -> 1;
                    case WEEKLY -> 7;
                    case BIWEEKLY -> 14;
                    default -> 0;
                };
                if (interval > 0) {
                    long distance = start.toEpochDay() - date.toEpochDay();
                    date = date.plusDays((distance + interval - 1) / interval * interval);
                }
                while (date.isBefore(start)) date = row.getFrequency().next(date);
            }
            for (; date.isBefore(end) && (until == null || !date.isAfter(until)); date = row.getFrequency().next(date)) {
                if ((row.getLastRunDate() != null && !date.isAfter(row.getLastRunDate()))
                        || booked.contains(new Run(row.getId(), date))) continue;
                days.get(date).events.add(new Event(row.getId(), Kind.RECURRING, name, row.getAmount(),
                        status(date, today, false), row.getType(), detail, row.getFrequency()));
            }
        }

        // Deadlines are reminders only. A repayment or deposit already appears on its booking date.
        for (var loan : loans.findByUserIdAndIsActiveTrueOrderByCreatedAtDesc(userId)) {
            boolean paid = loan.getStatus() == DebtLoanStatus.PAID || loan.getRemainingAmount().signum() <= 0;
            var due = loan.getDueDate();
            if (due != null && days.containsKey(due) && (!paid || !due.isAfter(today))) {
                days.get(due).events.add(new Event(loan.getId(), Kind.LOAN, loan.getName() + " · Hạn tất toán",
                        loan.getRemainingAmount(), status(due, today, paid), null, loan.getLenderName(), null));
            }
            for (var installment : DebtInstallmentSchedule.between(loan, start, end.minusDays(1))) {
                days.get(installment.date()).events.add(new Event(loan.getId() + "/installment", Kind.LOAN,
                        loan.getName() + " · Kỳ trả tháng", installment.amount(),
                        status(installment.date(), today, false), null, loan.getLenderName(), RecurringFrequency.MONTHLY));
            }
        }
        for (var item : receivables.findByUserIdAndIsActiveTrueAndDueDateGreaterThanEqualAndDueDateLessThan(userId, start, end)) {
            var day = days.get(item.getDueDate());
            if (day == null) continue;
            boolean paid = item.getStatus() == ReceivableStatus.PAID || item.getRemainingAmount().signum() <= 0;
            day.events.add(new Event(item.getId(), Kind.RECEIVABLE, item.getName(), item.getRemainingAmount(),
                    status(item.getDueDate(), today, paid), null, item.getBorrowerName(), null));
        }
        for (var goal : goals.findCalendarGoals(userId, start, end)) {
            var missing = goal.getTargetAmount().subtract(goal.getWallet().getBalance()).max(ZERO);
            boolean complete = goal.getStatus() == SavingGoalStatus.FULFILLED
                    || goal.getStatus() == SavingGoalStatus.COMPLETED || missing.signum() == 0;
            days.get(goal.getTargetDate()).events.add(new Event(goal.getId(), Kind.SAVING, goal.getName(),
                    complete ? ZERO : missing, status(goal.getTargetDate(), today, complete),
                    null, goal.getWallet().getName(), null));
        }
        return FinancialCalendarResponse.builder().today(today)
                .days(days.entrySet().stream().map(e -> e.getValue().day(e.getKey())).toList()).build();
    }

    private static Status status(LocalDate due, LocalDate today, boolean complete) {
        if (complete) return Status.COMPLETED;
        if (due.isBefore(today)) return Status.OVERDUE;
        return due.equals(today) ? Status.DUE_TODAY : Status.UPCOMING;
    }

    private record Run(String id, LocalDate date) {}

    private static final class Bucket {
        BigDecimal income = ZERO, expense = ZERO;
        long bookings;
        final List<Event> events = new ArrayList<>();

        Day day(LocalDate date) {
            return new Day(date, income, expense, bookings, events);
        }
    }
}
