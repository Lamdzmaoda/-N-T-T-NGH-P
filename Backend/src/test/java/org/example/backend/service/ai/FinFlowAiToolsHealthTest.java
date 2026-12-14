package org.example.backend.service.ai;

import org.example.backend.dto.response.analytics.HealthResponse;
import org.example.backend.dto.request.analytics.ForecastRequest;
import org.example.backend.dto.response.analytics.ForecastResponse;
import org.example.backend.dto.response.analytics.MonthlyReportResponse.Snapshot;
import org.example.backend.service.analytics.HealthService;
import org.example.backend.service.analytics.ForecastService;
import org.example.backend.service.analytics.MonthlyReportService;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.ai.chat.model.ToolContext;

import java.time.YearMonth;
import java.time.LocalDate;
import java.time.ZoneId;
import java.math.BigDecimal;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.*;

class FinFlowAiToolsHealthTest {
    private final HealthService health = mock(HealthService.class);
    private final MonthlyReportService monthlyReports = mock(MonthlyReportService.class);
    private final ForecastService forecasts = mock(ForecastService.class);
    private final FinFlowAiTools tools = spy(new FinFlowAiTools(
            null, null, null, null, null, null, null, health, forecasts, null, monthlyReports));
    private final ToolContext context = new ToolContext(Map.of("userId", "user"));

    @Test
    void purchaseSimulationPassesSelectedDateAndExtendsForecastWhenNeeded() {
        var today = LocalDate.now(ZoneId.of("Asia/Ho_Chi_Minh"));
        var purchase = today.plusDays(45);
        var zero = BigDecimal.ZERO;
        var totals = new ForecastResponse.Totals(zero, zero, zero, zero, 1, zero, null, zero);
        when(forecasts.project(eq("user"), any(LocalDate.class), any(ForecastRequest.class))).thenReturn(
                ForecastResponse.builder().opening(zero).start(today).end(today.plusDays(89))
                        .baseline(totals).projected(totals).days(List.of()).notices(List.of())
                        .outflows(new ForecastResponse.Outflows(zero, zero, zero, zero, zero)).build());

        var answer = tools.simulateLargePurchase("Điện thoại", 6_000_000, purchase.toString(), 30, context);
        var request = ArgumentCaptor.forClass(ForecastRequest.class);
        verify(forecasts).project(eq("user"), any(LocalDate.class), request.capture());
        assertEquals(90, request.getValue().getDays());
        assertEquals(purchase, request.getValue().getExpense().date());
        assertTrue(answer.contains(purchase.toString()));
    }

    @Test
    void monthlyExplanationUsesSavedSnapshotInsteadOfRecalculatingLiveData() {
        var month = YearMonth.of(2026, 12);
        var snapshot = new Snapshot("2026-12", BigDecimal.valueOf(15_000_000), BigDecimal.valueOf(12_400_000),
                BigDecimal.valueOf(2_600_000), null, null, null, null, List.of(), List.of());
        when(monthlyReports.findSaved("user", month)).thenReturn(Optional.of(snapshot));

        String answer = tools.generateMonthlyFinancialReport(12, 2026, context);

        assertTrue(answer.contains("Bản tổng kết đã chốt kỳ 2026-12"));
        assertTrue(answer.contains("2600000"));
        verify(tools, never()).getMonthOverMonthComparison(anyInt(), anyInt(), any());
    }

    @Test
    void analysisSeparatesMissingDataFromZeroPoints() {
        when(health.calculate(eq("user"), any(), eq(true))).thenReturn(HealthResponse.builder()
                .earned(8).available(60).score(13).level("Cần chú ý")
                .criteria(List.of(
                        new HealthResponse.Criterion("Ngân sách", 0, 15, 15, "Đã vượt mức.", ""),
                        new HealthResponse.Criterion("Dự phòng", 0, 0, 20, "Thiếu lịch sử.", "")))
                .build());

        String analysis = tools.getFinancialHealthAnalysis(true, context);

        assertTrue(analysis.contains("8 ÷ 60 × 100"));
        assertTrue(analysis.contains("Ngân sách: 0/15 điểm"));
        assertTrue(analysis.contains("Dự phòng: chưa chấm"));
    }

    @Test
    void historicalReportDoesNotUseCurrentHealthScore() {
        var past = YearMonth.now(ZoneId.of("Asia/Ho_Chi_Minh")).minusMonths(1);
        int month = past.getMonthValue();
        int year = past.getYear();
        doReturn("").when(tools).getMonthOverMonthComparison(month, year, context);
        doReturn("").when(tools).getCategoryExpenseBreakdown(month, year, context);
        doReturn("").when(tools).getBudgetStatus(month, year, context);
        doReturn("").when(tools).getSavingGoalsProgress(context);

        String report = tools.generateMonthlyFinancialReport(month, year, context);

        assertTrue(report.contains("chưa có điểm sức khỏe tài chính đã lưu cho kỳ này"));
        assertFalse(report.contains("/100"));
        verifyNoInteractions(health);
    }
}
