package org.example.backend.controller.analytics;

import jakarta.validation.Valid;
import org.example.backend.service.analytics.HealthService;
import org.example.backend.service.analytics.MonthlyReportService;
import org.example.backend.service.analytics.ReportInsightsService;
import org.example.backend.dto.request.analytics.ReportInsightsRequest;
import org.example.backend.dto.response.analytics.ReportInsightsResponse;
import org.example.backend.dto.response.analytics.MonthlyReportResponse;
import org.example.backend.dto.response.analytics.HealthResponse;
import io.swagger.v3.oas.annotations.Operation;
import org.example.backend.dto.request.analytics.ForecastRequest;
import org.example.backend.dto.response.analytics.ForecastResponse;
import org.example.backend.service.analytics.ForecastService;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import lombok.extern.slf4j.Slf4j;
import org.example.backend.dto.ApiResponse;
import org.example.backend.dto.response.analytics.CashFlowResponse;
import org.example.backend.dto.response.analytics.CategoryExpenseResponse;
import org.example.backend.dto.response.analytics.DashboardSummaryResponse;
import org.example.backend.service.analytics.AnalyticsService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;
import java.time.YearMonth;
import java.util.List;

@Slf4j // Hỗ trợ ghi log ra console
@RestController // Đánh dấu là REST API Controller trả về JSON
@RequestMapping("/analytics") // Đường dẫn gốc là /users
@RequiredArgsConstructor // Tự động tạo Constructor để Spring tiêm (Inject) các Service vào
@FieldDefaults(
        level = AccessLevel.PRIVATE,
        makeFinal = true) // Tự động biến các biến khai báo thành 'private final'
public class AnalyticsController {

    AnalyticsService analyticsService;
    ForecastService forecastService;
    HealthService healthService;
    MonthlyReportService monthlyReportService;
    ReportInsightsService reportInsightsService;

    @Operation(summary = "Chọn lọc các biến động đáng chú ý giữa hai kỳ báo cáo")
    @PostMapping("/report-insights")
    public ApiResponse<ReportInsightsResponse> reportInsights(@Valid @RequestBody ReportInsightsRequest request) {
        return ApiResponse.<ReportInsightsResponse>builder().result(reportInsightsService.analyze(request)).build();
    }

    @Operation(summary = "Xem bản tổng kết tháng đã lưu của tài khoản hiện tại")
    @GetMapping("/monthly-reports")
    public ApiResponse<MonthlyReportResponse> monthlyReport(@RequestParam(required = false) YearMonth month) {
        return ApiResponse.<MonthlyReportResponse>builder().result(monthlyReportService.currentUserReport(month)).build();
    }

    @Operation(summary = "Điểm sức khỏe tài chính tháng hiện tại")
    @GetMapping("/health")
    public ApiResponse<HealthResponse> health(@RequestParam(defaultValue = "false") boolean confirmNoDebt) {
        return ApiResponse.<HealthResponse>builder().result(healthService.current(confirmNoDebt)).build();
    }

    @Operation(summary = "Dự báo dòng tiền trong 7, 30 hoặc 90 ngày")
    @GetMapping("/forecast")
    public ApiResponse<ForecastResponse> forecast(@RequestParam(defaultValue = "30") int days) {
        return ApiResponse.<ForecastResponse>builder()
                .result(forecastService.project(ForecastRequest.builder().days(days).build()))
                .build();
    }

    @Operation(summary = "Tính thử dòng tiền, không ghi vào ví")
    @PostMapping("/forecast/simulate")
    public ApiResponse<ForecastResponse> simulate(@Valid @RequestBody ForecastRequest request) {
        return ApiResponse.<ForecastResponse>builder()
                .result(forecastService.project(request))
                .build();
    }

    /**
     * API: Lấy tổng quan Dashboard (Tổng thu, Tổng chi, Tiết kiệm, % tăng trưởng)
     * URL: GET /api/analytics/dashboard-summary?month=11&year=2026
     * (Nếu client không truyền month/year thì mặc định lấy tháng và năm hiện tại)
     */
    @GetMapping("/dashboard-summary")
    public ApiResponse<DashboardSummaryResponse> getDashboardSummary(
            @RequestParam(required = false) Integer month,
            @RequestParam(required = false) Integer year
    ){
        LocalDate now = LocalDate.now();
        int queryMonth = (month != null) ? month : now.getMonthValue();
        int queryYear = (year != null) ? year : now.getYear();

        return ApiResponse.<DashboardSummaryResponse>builder()
                .result(analyticsService.getDashboardSummary(queryMonth,queryYear))
                .build();
    }

    @GetMapping("/cash-flow")
    public ApiResponse<List<CashFlowResponse>> getCashFlow(
            @RequestParam(required = false) Integer year
    ) {
        int queryYear = (year != null) ? year : LocalDate.now().getYear();
        return ApiResponse.<List<CashFlowResponse>>builder()
                .result(analyticsService.getCashFlow(queryYear))
                .build();
    }
    @GetMapping("/category-expenses")
    public  ApiResponse<List<CategoryExpenseResponse>> getCategoryExpenses(
            @RequestParam(required = false) Integer day,
            @RequestParam(required = false) Integer month,
            @RequestParam(required = false) Integer year
    ){
        LocalDate now = LocalDate.now();

        Integer queryMonth = month;
        if(day == null && month == null && year == null){
            queryMonth = now.getMonthValue();
        }
        int queryYear = (year != null) ? year : now.getYear();

        return ApiResponse.<List<CategoryExpenseResponse>>builder()
                .result(analyticsService.getCategoryExpenses(day, queryMonth, queryYear))
                .build();
    }
}
