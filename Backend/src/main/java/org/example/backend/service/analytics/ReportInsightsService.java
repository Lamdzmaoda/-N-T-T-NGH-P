package org.example.backend.service.analytics;

import lombok.RequiredArgsConstructor;
import org.example.backend.dto.request.analytics.ReportInsightsRequest;
import org.example.backend.dto.response.analytics.CategoryExpenseResponse;
import org.example.backend.dto.response.analytics.ReportInsightsResponse;
import org.example.backend.dto.response.analytics.ReportInsightsResponse.Insight;
import org.example.backend.service.ai.AiService;
import org.example.backend.service.auth.AuthenticationService;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.text.NumberFormat;
import java.time.YearMonth;
import java.util.ArrayList;
import java.util.Collections;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.CompletionException;
import java.util.concurrent.ConcurrentHashMap;

@Service
@RequiredArgsConstructor
public class ReportInsightsService {
    private static final Locale VIETNAMESE = Locale.forLanguageTag("vi-VN");
    private static final BigDecimal ONE_HUNDRED = BigDecimal.valueOf(100);

    private final AnalyticsService analyticsService;
    private final AuthenticationService authenticationService;
    private final AiService aiService;
    private final Map<CacheKey, ReportInsightsResponse> cache = Collections.synchronizedMap(
            new LinkedHashMap<>(16, 0.75f, true) {
                @Override
                protected boolean removeEldestEntry(Map.Entry<CacheKey, ReportInsightsResponse> eldest) {
                    return size() > 128;
                }
            });
    private final Map<CacheKey, CompletableFuture<ReportInsightsResponse>> inFlight = new ConcurrentHashMap<>();

    public ReportInsightsResponse analyze(ReportInsightsRequest request) {
        String userId = authenticationService.getUserByContext().getId();
        if (request.current().equals(request.previous())) return new ReportInsightsResponse(List.of());

        List<Insight> candidates = candidates(request.current(), request.previous());
        if (candidates.isEmpty()) return new ReportInsightsResponse(List.of());
        CacheKey key = new CacheKey(userId, request, candidates);
        var pending = new CompletableFuture<ReportInsightsResponse>();
        var existing = inFlight.putIfAbsent(key, pending);
        if (existing != null) {
            try {
                return existing.join();
            } catch (CompletionException failure) {
                if (failure.getCause() instanceof RuntimeException cause) throw cause;
                throw failure;
            }
        }
        try {
            var cached = cache.get(key);
            if (cached != null) {
                pending.complete(cached);
                return cached;
            }
            List<String> evidence = candidates.stream().map(item -> item.title() + ". " + item.detail()).toList();
            var response = new ReportInsightsResponse(aiService.rankReportInsights(evidence).stream()
                    .map(candidates::get)
                    .toList());
            cache.put(key, response);
            pending.complete(response);
            return response;
        } catch (RuntimeException failure) {
            pending.completeExceptionally(failure);
            throw failure;
        } finally {
            inFlight.remove(key, pending);
        }
    }

    private List<Insight> candidates(YearMonth current, YearMonth previous) {
        var now = analyticsService.getDashboardSummary(current.getMonthValue(), current.getYear());
        var old = analyticsService.getDashboardSummary(previous.getMonthValue(), previous.getYear());
        List<Insight> candidates = new ArrayList<>();
        addChange(candidates, "Tổng chi tiêu", now.getTotalExpense(), old.getTotalExpense());
        addChange(candidates, "Tổng thu nhập", now.getTotalIncome(), old.getTotalIncome());
        addChange(candidates, "Thu trừ chi", now.getTotalSavings(), old.getTotalSavings());

        List<CategoryExpenseResponse> currentCategories =
                analyticsService.getCategoryExpenses(null, current.getMonthValue(), current.getYear());
        List<CategoryExpenseResponse> previousCategories =
                analyticsService.getCategoryExpenses(null, previous.getMonthValue(), previous.getYear());
        Map<String, CategoryChange> changes = new LinkedHashMap<>();
        currentCategories.forEach(row -> changes.put(row.getCategoryId(),
                new CategoryChange(row.getCategoryName(), row.getAmount(), BigDecimal.ZERO)));
        previousCategories.forEach(row -> changes.compute(row.getCategoryId(), (id, match) -> match == null
                ? new CategoryChange(row.getCategoryName(), BigDecimal.ZERO, row.getAmount())
                : new CategoryChange(match.name(), match.current(), row.getAmount())));

        BigDecimal expenseChange = now.getTotalExpense().subtract(old.getTotalExpense());
        changes.values().stream()
                .filter(row -> row.delta().signum() > 0)
                .sorted(Comparator.comparing(CategoryChange::delta).reversed().thenComparing(CategoryChange::name))
                .limit(2)
                .forEach(row -> addCategoryChange(candidates, row, expenseChange));
        changes.values().stream()
                .filter(row -> row.delta().signum() < 0)
                .sorted(Comparator.comparing(CategoryChange::delta).thenComparing(CategoryChange::name))
                .limit(2)
                .forEach(row -> addCategoryChange(candidates, row, expenseChange));

        var largest = currentCategories.stream()
                .filter(row -> row.getAmount().signum() > 0)
                .sorted(Comparator.comparing(CategoryExpenseResponse::getAmount).reversed()
                        .thenComparing(CategoryExpenseResponse::getCategoryId))
                .limit(2)
                .toList();
        BigDecimal largestSpend = largest.stream().map(CategoryExpenseResponse::getAmount)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        if (now.getTotalExpense().signum() > 0
                && largestSpend.multiply(BigDecimal.valueOf(2)).compareTo(now.getTotalExpense()) >= 0) {
            String names = String.join(" và ", largest.stream().map(CategoryExpenseResponse::getCategoryName).toList());
            candidates.add(new Insight("Chi tiêu tập trung", "%s chiếm %s tổng chi kỳ báo cáo (%s)."
                    .formatted(names, percentage(largestSpend, now.getTotalExpense()), money(largestSpend))));
        }
        return List.copyOf(candidates);
    }

    private static void addChange(List<Insight> candidates, String label, BigDecimal current, BigDecimal previous) {
        BigDecimal delta = current.subtract(previous);
        if (delta.signum() == 0) return;
        String direction = delta.signum() > 0 ? "tăng" : "giảm";
        candidates.add(new Insight(label + " " + direction,
                "%s %s so với kỳ đối chiếu. Kỳ báo cáo %s, kỳ đối chiếu %s."
                        .formatted(direction.equals("tăng") ? "Tăng" : "Giảm", money(delta.abs()), money(current), money(previous))));
    }

    private static void addCategoryChange(List<Insight> candidates, CategoryChange row, BigDecimal expenseChange) {
        BigDecimal delta = row.delta();
        boolean contributes = delta.signum() == expenseChange.signum() && delta.abs().compareTo(expenseChange.abs()) <= 0;
        String detail = "%s %s so với kỳ đối chiếu."
                .formatted(delta.signum() > 0 ? "Tăng" : "Giảm", money(delta.abs()));
        if (contributes) {
            detail += " Chiếm %s mức %s ròng của tổng chi."
                    .formatted(percentage(delta.abs(), expenseChange.abs()), delta.signum() > 0 ? "tăng" : "giảm");
        }
        candidates.add(new Insight(row.name() + (delta.signum() > 0 ? " tăng chi" : " giảm chi"), detail));
    }

    private static String percentage(BigDecimal part, BigDecimal total) {
        NumberFormat format = NumberFormat.getNumberInstance(VIETNAMESE);
        format.setMaximumFractionDigits(1);
        return format.format(part.multiply(ONE_HUNDRED).divide(total, 1, RoundingMode.HALF_UP)) + "%";
    }

    private static String money(BigDecimal value) {
        return NumberFormat.getIntegerInstance(VIETNAMESE).format(value) + " ₫";
    }

    private record CacheKey(String userId, ReportInsightsRequest periods, List<Insight> candidates) {}

    private record CategoryChange(String name, BigDecimal current, BigDecimal previous) {
        BigDecimal delta() {
            return current.subtract(previous);
        }
    }
}
