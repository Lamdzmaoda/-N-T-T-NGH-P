package org.example.backend.service.analytics;

import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import org.example.backend.dto.response.analytics.HealthResponse;
import org.example.backend.dto.response.analytics.HealthResponse.Criterion;
import org.example.backend.entity.debt.DebtLoan;
import org.example.backend.enums.DebtLoanStatus;
import org.example.backend.enums.TransactionType;
import org.example.backend.enums.WalletType;
import org.example.backend.repository.budget.BudgetRepository;
import org.example.backend.repository.debt.DebtLoanRepository;
import org.example.backend.repository.transaction.TransactionRepository;
import org.example.backend.repository.wallet.WalletRepository;
import org.example.backend.service.auth.AuthenticationService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.text.NumberFormat;
import java.time.LocalDate;
import java.time.YearMonth;
import java.time.ZoneId;
import java.time.temporal.ChronoUnit;
import java.util.*;

import static java.math.BigDecimal.ZERO;

@Service
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
@Transactional(readOnly = true)
public class HealthService {
    AuthenticationService auth;
    TransactionRepository transactions;
    DebtLoanRepository debts;
    WalletRepository wallets;
    BudgetRepository budgets;

    public HealthResponse current(boolean confirmNoDebt) {
        return calculate(auth.getUserByContext().getId(), LocalDate.now(ZoneId.of("Asia/Ho_Chi_Minh")), confirmNoDebt);
    }

    public HealthResponse calculate(String userId, LocalDate today, boolean confirmNoDebt) {
        var month = YearMonth.from(today);
        var first = month.atDay(1);
        var income = ZERO;
        var expense = ZERO;
        var comparable = new HashMap<YearMonth, BigDecimal>();
        var monthlyLiving = new HashMap<YearMonth, BigDecimal>();
        var monthlyIncome = new HashMap<YearMonth, BigDecimal>();
        var dailyLiving = new TreeMap<LocalDate, BigDecimal>();
        LocalDate firstRecordedDay = today;
        boolean monthEnded = today.equals(month.atEndOfMonth());
        var spending = new HashMap<String, BigDecimal>();
        for (var tx : transactions.findDashboardTransactionsBetween(userId, first.minusMonths(3).atStartOfDay(),
                today.plusDays(1).atStartOfDay().minusNanos(1000))) {
            var date = tx.getTransactionDate().toLocalDate();
            var amount = tx.getAmount();
            if (tx.getType() != TransactionType.INCOME && tx.getType() != TransactionType.EXPENSE) continue;
            if (date.isBefore(firstRecordedDay)) firstRecordedDay = date;
            if (tx.getType() == TransactionType.EXPENSE && !isLoanInterest(tx.getNote())) {
                dailyLiving.merge(date, amount, BigDecimal::add);
                if (date.isBefore(first)) monthlyLiving.merge(YearMonth.from(date), amount, BigDecimal::add);
            }
            if (date.isBefore(first)) {
                var historicalMonth = YearMonth.from(date);
                if (tx.getType() == TransactionType.INCOME) {
                    monthlyIncome.merge(historicalMonth, amount, BigDecimal::add);
                    continue;
                }
                if (tx.getType() != TransactionType.EXPENSE) continue;
                if (monthEnded || (historicalMonth.lengthOfMonth() >= today.getDayOfMonth()
                        && date.getDayOfMonth() <= today.getDayOfMonth())) {
                    comparable.merge(historicalMonth, amount, BigDecimal::add);
                }
            } else if (tx.getType() == TransactionType.INCOME) {
                income = income.add(amount);
            } else if (tx.getType() == TransactionType.EXPENSE) {
                expense = expense.add(amount);
                if (tx.getCategory() != null) spending.merge(tx.getCategory().getId(), amount, BigDecimal::add);
            }
        }

        var loans = debts.findByUserIdAndIsActiveTrueOrderByCreatedAtDesc(userId).stream()
                .filter(l -> l.getStatus() != DebtLoanStatus.PAID && l.getRemainingAmount().signum() > 0).toList();
        var payments = loans.stream().map(DebtLoan::getMonthlyPayment).filter(Objects::nonNull)
                .reduce(ZERO, BigDecimal::add);
        boolean complete = loans.stream().allMatch(l -> l.getMonthlyPayment() != null);
        var liquid = wallets.findByUserIdAndIsActiveTrue(userId).stream()
                .filter(w -> Boolean.TRUE.equals(w.getIncludeInTotal()) && w.getType() != WalletType.CREDIT)
                .map(w -> w.getBalance()).reduce(ZERO, BigDecimal::add);

        var limit = ZERO;
        var excess = ZERO;
        var covered = ZERO;
        for (var b : budgets.findByUserIdAndMonthAndYear(userId, month.getMonthValue(), month.getYear())) {
            if (b.getAmount().signum() <= 0) continue;
            var spent = spending.getOrDefault(b.getCategory().getId(), ZERO);
            covered = covered.add(spent);
            limit = limit.add(b.getAmount());
            excess = excess.add(spent.subtract(b.getAmount()).max(ZERO));
        }

        var living = estimateLiving(monthlyLiving.values(), dailyLiving, firstRecordedDay, today);
        var avgPastIncome = averagePositive(monthlyIncome.values());
        boolean usingEstimatedIncome = !monthEnded && avgPastIncome.compareTo(income) > 0;
        var debtIncome = usingEstimatedIncome ? avgPastIncome : income;
        var items = List.of(
                saving(income, expense),
                control(expense, comparable.values(), monthEnded, today.getDayOfMonth()),
                debt(loans, payments, complete, debtIncome, usingEstimatedIncome, today, confirmNoDebt),
                reserve(liquid, living, complete ? payments : null),
                budget(limit, excess, covered, expense));
        int available = items.stream().mapToInt(Criterion::available).sum();
        int earned = items.stream().mapToInt(Criterion::earned).sum();
        Integer score = available >= 60 && items.stream().filter(i -> i.available() > 0).count() >= 3
                && income.signum() > 0 && expense.signum() > 0 ? (int) Math.round(earned * 100.0 / available) : null;
        return HealthResponse.builder().asOf(today).score(score).earned(earned).available(available)
                .level(score == null ? "Chưa đủ dữ liệu" : score >= 90 ? "Rất tốt" : score >= 75 ? "Tốt"
                        : score >= 60 ? "Khá" : score >= 40 ? "Cần cải thiện" : "Cần chú ý")
                .criteria(items).noOpenLoans(loans.isEmpty()).build();
    }

    private static String money(BigDecimal value) {
        return NumberFormat.getIntegerInstance(Locale.forLanguageTag("vi-VN")).format(value) + " ₫";
    }

    private static boolean isLoanInterest(String note) {
        return note != null && (note.startsWith("[Trả lãi] ") || note.startsWith("Trả lãi vay: "));
    }

    private record LivingEstimate(BigDecimal monthly, String basis) {}

    private static LivingEstimate estimateLiving(Collection<BigDecimal> completedMonths,
                                                  NavigableMap<LocalDate, BigDecimal> dailyLiving,
                                                  LocalDate firstRecordedDay, LocalDate today) {
        long historyDays = ChronoUnit.DAYS.between(firstRecordedDay, today) + 1;
        if (historyDays < 7) return null;
        List<BigDecimal> amounts = historyDays >= 30
                ? completedMonths.stream().filter(amount -> amount.signum() > 0).sorted().toList()
                : List.of();
        return switch (amounts.size()) {
            case 3 -> new LivingEstimate(amounts.get(1), "Trung vị 3 tháng trước có ghi nhận chi.");
            case 2 -> new LivingEstimate(amounts.get(0).add(amounts.get(1)).divide(BigDecimal.valueOf(2)),
                    "Trung bình 2 tháng trước có ghi nhận chi.");
            case 1 -> new LivingEstimate(amounts.getFirst(), "Tạm tính từ 1 tháng trước có ghi nhận chi.");
            default -> {
                var windowStart = today.minusDays(29);
                var start = firstRecordedDay.isAfter(windowStart) ? firstRecordedDay : windowStart;
                long days = ChronoUnit.DAYS.between(start, today) + 1;
                var total = dailyLiving.tailMap(start, true).values().stream().reduce(ZERO, BigDecimal::add);
                if (total.signum() <= 0) yield null;
                var monthly = total.multiply(BigDecimal.valueOf(30)).divide(BigDecimal.valueOf(days), 8, RoundingMode.HALF_UP);
                yield new LivingEstimate(monthly, "Ước tính sơ bộ từ " + days + " ngày, quy ra tháng 30 ngày.");
            }
        };
    }

    private static BigDecimal percent(BigDecimal value, BigDecimal base) {
        return value.movePointRight(2).divide(base, 10, RoundingMode.HALF_UP);
    }

    private static String display(BigDecimal n) {
        return n.setScale(2, RoundingMode.HALF_UP).stripTrailingZeros().toPlainString().replace('.', ',');
    }

    private static Criterion saving(BigDecimal income, BigDecimal expense) {
        String rule = "Tỷ lệ còn lại = (thu − chi) / thu. Từ 5%, 10%, 15%, 20%, 30% lần lượt được 8, 12, 16, 20, 25 điểm. Dương dưới 5% được 4 điểm, còn lại 0.";
        String name = "Tỷ lệ tiết kiệm";
        if (income.signum() <= 0) return new Criterion(name, 0, 0, 25, "Chưa có thu nhập tháng này.", rule);
        var rate = percent(income.subtract(expense), income);
        double r = rate.doubleValue();
        return new Criterion(name, r >= 30 ? 25 : r >= 20 ? 20 : r >= 15 ? 16 : r >= 10 ? 12 : r >= 5 ? 8 : r > 0 ? 4 : 0,
                25, 25, "Thu " + money(income) + ", chi " + money(expense) + ". Còn lại " + display(rate) + "%.", rule);
    }

    private static Criterion control(BigDecimal expense, Collection<BigDecimal> historical, boolean monthEnded, int day) {
        String name = "Kiểm soát chi tiêu";
        String rule = "So với trung bình cùng kỳ của 1–3 tháng trước có ghi nhận chi. Đến cuối tháng sẽ so theo trọn tháng. Không tăng được 20 điểm. Tăng đến 10%, 20%, 30%, 50%, 100% được 18, 15, 12, 8, 4 điểm. Cao hơn được 0.";
        var amounts = historical.stream().filter(amount -> amount.signum() > 0).toList();
        if (amounts.isEmpty()) return new Criterion(name, 0, 0, 20, "Chưa có khoản chi cùng kỳ trong 3 tháng trước để so sánh.", rule);
        var comparable = amounts.stream().reduce(ZERO, BigDecimal::add);
        var count = BigDecimal.valueOf(amounts.size());
        var growth = percent(expense.multiply(count).subtract(comparable), comparable);
        double r = growth.doubleValue();
        var period = monthEnded ? "trọn tháng" : "ngày 1–" + day;
        return new Criterion(name, r <= 0 ? 20 : r <= 10 ? 18 : r <= 20 ? 15 : r <= 30 ? 12 : r <= 50 ? 8 : r <= 100 ? 4 : 0,
                20, 20, "Chi " + money(expense) + ", trung bình cùng kỳ " + money(comparable.divide(count, 0, RoundingMode.HALF_UP))
                + " (" + period + ", " + amounts.size() + " tháng đối chiếu). Thay đổi " + display(growth) + "%.", rule);
    }
    private static BigDecimal averagePositive(Collection<BigDecimal> values) {
        var positives = values.stream().filter(v -> v.signum() > 0).toList();
        if (positives.isEmpty()) return ZERO;
        return positives.stream().reduce(ZERO, BigDecimal::add)
                .divide(BigDecimal.valueOf(positives.size()), 0, RoundingMode.HALF_UP);
    }
    private static Criterion debt(List<DebtLoan> loans, BigDecimal payments, boolean complete, BigDecimal income,
                                  boolean estimatedIncome, LocalDate today, boolean confirmed) {
        String name = "Quản lý nợ";
        String rule = "Gốc và lãi mỗi tháng / thu nhập tháng (nếu chưa hết tháng, lấy mức cao hơn giữa thu nhập tháng này và trung bình 1–3 tháng trước). Đến 10%, 20%, 30%, 40%, 50% được 12, 10, 8, 6, 3 điểm, cao hơn được 0. Hạn cuối khoản vay quá 0, 1–7, 8–30, trên 30 ngày được 8, 5, 2, 0 điểm.";
        if (loans.isEmpty()) return new Criterion(name, confirmed ? 20 : 0, confirmed ? 20 : 0, 20,
                confirmed ? "Bạn xác nhận không có nợ trong lần xem này." : "Chưa ghi nhận khoản vay còn dư nợ.", rule);
        boolean pressure = complete && income.signum() > 0;
        boolean dates = loans.stream().allMatch(l -> l.getDueDate() != null);
        long late = loans.stream().map(DebtLoan::getDueDate).filter(Objects::nonNull)
                .mapToLong(d -> ChronoUnit.DAYS.between(d, today)).reduce(0, Math::max);
        int points = dates ? (late == 0 ? 8 : late <= 7 ? 5 : late <= 30 ? 2 : 0) : 0;
        String detail = !complete ? "Bổ sung tiền trả mỗi tháng cho từng khoản vay." : "Cần ghi nhận thu nhập.";
        if (pressure) {
            var rate = percent(payments, income);
            double r = rate.doubleValue();
            points += r <= 10 ? 12 : r <= 20 ? 10 : r <= 30 ? 8 : r <= 40 ? 6 : r <= 50 ? 3 : 0;
            detail = "Phải trả " + money(payments) + "/tháng, bằng " + display(rate) + "% "
                    + (estimatedIncome ? "thu nhập tháng ước tính (" + money(income) + ")." : "thu nhập đã ghi.");
        }
        detail += dates ? (late > 0 ? " Quá hạn lâu nhất " + late + " ngày." : " Chưa quá hạn.") : " Còn thiếu hạn trả.";
        return new Criterion(name, points, (pressure ? 12 : 0) + (dates ? 8 : 0), 20, detail, rule);
    }

    private static Criterion reserve(BigDecimal liquid, LivingEstimate living, BigDecimal payments) {
        String name = "Khả năng dự phòng";
        String rule = "Tiền khả dụng chia cho chi phí tháng. Chi phí gồm chi đã ghi (trừ lãi vay) và tiền trả nợ mỗi tháng. Từ 30 ngày lịch sử, ưu tiên trung vị 3 tháng, trung bình 2 tháng hoặc số ghi nhận của 1 tháng trước. Với 7–29 ngày lịch sử hoặc chưa có tháng trước để dùng, quy đổi theo ngày từ tối đa 30 ngày gần nhất. Từ 1, 2, 3, 4, 6 tháng được 8, 12, 15, 17, 20 điểm. Dương dưới 1 tháng được 4, còn lại 0.";
        if (payments == null || living == null) return new Criterion(name, 0, 0, 20,
                payments == null ? "Cần đủ tiền trả mỗi tháng của các khoản vay." : "Cần có chi tiêu đã ghi và ít nhất 7 ngày lịch sử thu chi.", rule);
        var cost = living.monthly().add(payments);
        var months = liquid.max(ZERO).divide(cost, 8, RoundingMode.HALF_UP);
        double m = months.doubleValue();
        return new Criterion(name, m >= 6 ? 20 : m >= 4 ? 17 : m >= 3 ? 15 : m >= 2 ? 12 : m >= 1 ? 8 : m > 0 ? 4 : 0,
                20, 20, money(liquid) + " khả dụng, chi phí " + money(cost) + "/tháng. Đủ khoảng " + display(months)
                + " tháng. " + living.basis(), rule);
    }

    private static Criterion budget(BigDecimal limit, BigDecimal excess, BigDecimal covered, BigDecimal expense) {
        String name = "Tuân thủ ngân sách";
        String rule = "Cộng phần vượt của từng danh mục rồi chia tổng hạn mức. Không vượt được 15 điểm. Vượt đến 5%, 10%, 20%, 30%, 50% được 14, 12, 9, 6, 3 điểm. Cao hơn được 0.";
        if (limit.signum() <= 0) return new Criterion(name, 0, 0, 15, "Chưa đặt ngân sách tháng này.", rule);
        var rate = percent(excess, limit);
        double r = rate.doubleValue();
        return new Criterion(name, r == 0 ? 15 : r <= 5 ? 14 : r <= 10 ? 12 : r <= 20 ? 9 : r <= 30 ? 6 : r <= 50 ? 3 : 0,
                15, 15, "Vượt " + money(excess) + " trên " + money(limit) + " (" + display(rate) + "%). Có "
                + money(covered) + " trong tổng chi " + money(expense) + " thuộc danh mục có ngân sách.", rule);
    }

}
