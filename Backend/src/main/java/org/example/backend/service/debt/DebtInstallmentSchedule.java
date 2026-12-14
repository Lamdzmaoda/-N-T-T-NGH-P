package org.example.backend.service.debt;

import org.example.backend.entity.debt.DebtLoan;
import org.example.backend.enums.DebtLoanStatus;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.YearMonth;
import java.util.ArrayList;
import java.util.List;

import static java.math.BigDecimal.ZERO;

public final class DebtInstallmentSchedule {
    private DebtInstallmentSchedule() {}

    public static BigDecimal currentRemaining(DebtLoan loan) {
        var amount = loan.getMonthlyPayment();
        if (loan.getNextPaymentDate() == null || amount == null || amount.signum() <= 0
                || loan.getStatus() == DebtLoanStatus.PAID || loan.getRemainingAmount().signum() <= 0) {
            return null;
        }
        return amount.subtract(paid(loan)).max(ZERO);
    }

    static BigDecimal paid(DebtLoan loan) {
        return loan.getInstallmentPaid() == null ? ZERO : loan.getInstallmentPaid();
    }

    static int anchor(DebtLoan loan) {
        return loan.getInstallmentDay() == null ? loan.getNextPaymentDate().getDayOfMonth() : loan.getInstallmentDay();
    }

    static LocalDate dateInMonth(YearMonth month, int anchorDay) {
        return month.atDay(Math.min(anchorDay, month.lengthOfMonth()));
    }

    public static List<Installment> between(DebtLoan loan, LocalDate from, LocalDate through) {
        var remaining = currentRemaining(loan);
        var first = loan.getNextPaymentDate();
        if (remaining == null || first.isAfter(through)) return List.of();
        var maturity = loan.getDueDate();
        var last = maturity != null && maturity.isBefore(through) ? maturity : through;
        if (last.isBefore(first) || last.isBefore(from)) return List.of();

        var firstMonth = YearMonth.from(first);
        var month = YearMonth.from(first.isBefore(from) ? from : first);
        var lastMonth = YearMonth.from(last);
        int anchorDay = anchor(loan);
        var result = new ArrayList<Installment>();
        for (; !month.isAfter(lastMonth); month = month.plusMonths(1)) {
            boolean current = month.equals(firstMonth);
            var date = current ? first : dateInMonth(month, anchorDay);
            var amount = current ? remaining : loan.getMonthlyPayment();
            if (!date.isBefore(from) && !date.isAfter(last) && amount.signum() > 0) {
                result.add(new Installment(date, amount));
            }
        }
        return result;
    }

    public record Installment(LocalDate date, BigDecimal amount) {}
}
