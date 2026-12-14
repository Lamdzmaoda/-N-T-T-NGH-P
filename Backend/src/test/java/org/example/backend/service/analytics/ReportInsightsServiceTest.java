package org.example.backend.service.analytics;

import org.example.backend.dto.request.analytics.ReportInsightsRequest;
import org.example.backend.dto.response.analytics.CategoryExpenseResponse;
import org.example.backend.dto.response.analytics.DashboardSummaryResponse;
import org.example.backend.entity.User.User;
import org.example.backend.service.ai.AiService;
import org.example.backend.service.auth.AuthenticationService;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.time.YearMonth;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

class ReportInsightsServiceTest {
    private final AnalyticsService analytics = mock(AnalyticsService.class);
    private final AuthenticationService authentication = mock(AuthenticationService.class);
    private final AiService ai = mock(AiService.class);
    private final ReportInsightsService service = new ReportInsightsService(analytics, authentication, ai);

    @Test
    void returnsServerEvidenceInAiOrderAndReusesItOnlyWhenEvidenceMatches() {
        User user = mock(User.class);
        when(user.getId()).thenReturn("user-1");
        when(authentication.getUserByContext()).thenReturn(user);
        when(analytics.getDashboardSummary(12, 2026)).thenReturn(summary(50, 100));
        when(analytics.getDashboardSummary(11, 2026)).thenReturn(summary(40, 20));
        when(analytics.getCategoryExpenses(null, 12, 2026)).thenReturn(List.of(category(80)));
        when(analytics.getCategoryExpenses(null, 11, 2026)).thenReturn(List.of(category(10)));
        when(ai.rankReportInsights(anyList())).thenReturn(List.of(3, 0));
        var periods = new ReportInsightsRequest(YearMonth.of(2026, 12), YearMonth.of(2026, 11));

        var response = service.analyze(periods);
        assertThat(response.insights()).hasSize(2);
        assertThat(response.insights().getFirst().title()).isEqualTo("Ăn uống tăng chi");
        assertThat(response.insights().getFirst().detail()).contains("70 ₫", "87,5%");
        assertThat(response.insights().getLast().title()).isEqualTo("Tổng chi tiêu tăng");
        assertThat(service.analyze(periods)).isEqualTo(response);
        verify(ai).rankReportInsights(anyList());

        when(analytics.getCategoryExpenses(null, 12, 2026)).thenReturn(List.of(category(70)));
        assertThat(service.analyze(periods).insights().getFirst().detail()).contains("60 ₫");
        verify(ai, times(2)).rankReportInsights(anyList());
    }

    @Test
    void samePeriodDoesNotCallAi() {
        User user = mock(User.class);
        when(authentication.getUserByContext()).thenReturn(user);
        var month = YearMonth.of(2026, 12);

        assertThat(service.analyze(new ReportInsightsRequest(month, month)).insights()).isEmpty();
        verifyNoInteractions(analytics, ai);
    }

    private static DashboardSummaryResponse summary(long income, long expense) {
        return DashboardSummaryResponse.builder().totalIncome(BigDecimal.valueOf(income))
                .totalExpense(BigDecimal.valueOf(expense)).totalSavings(BigDecimal.valueOf(income - expense)).build();
    }

    private static CategoryExpenseResponse category(long amount) {
        return CategoryExpenseResponse.builder().categoryId("food").categoryName("Ăn uống")
                .amount(BigDecimal.valueOf(amount)).build();
    }
}
