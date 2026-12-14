package org.example.backend.controller.admin;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import org.example.backend.dto.ApiResponse;
import org.example.backend.dto.response.admin.*;
import org.example.backend.service.admin.AdminDashboardService;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/admin/dashboard")
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
@Tag(name = "Admin Dashboard", description = "Thống kê tổng quan và giám sát tình trạng hệ thống")
@PreAuthorize("hasRole('ADMIN')")
public class AdminDashboardController {

    AdminDashboardService adminDashboardService;

    @GetMapping("/summary")
    @Operation(summary = "Số liệu tổng quan toàn hệ thống")
    public ApiResponse<AdminDashboardSummaryResponse> summary() {
        return ApiResponse.<AdminDashboardSummaryResponse>builder()
                .code(HttpStatus.OK.value())
                .result(adminDashboardService.summary())
                .build();
    }

    @GetMapping("/registrations")
    @Operation(summary = "Số tài khoản đăng ký theo tháng")
    public ApiResponse<List<AdminRegistrationPointResponse>> registrations(
            @RequestParam(defaultValue = "6") int months) {
        return ApiResponse.<List<AdminRegistrationPointResponse>>builder()
                .code(HttpStatus.OK.value())
                .result(adminDashboardService.registrationPoints(months))
                .build();
    }

    @GetMapping("/transactions")
    @Operation(summary = "Thu chi toàn hệ thống theo tháng")
    public ApiResponse<List<AdminTransactionPointResponse>> transactions(
            @RequestParam(defaultValue = "6") int months) {
        return ApiResponse.<List<AdminTransactionPointResponse>>builder()
                .code(HttpStatus.OK.value())
                .result(adminDashboardService.transactionPoints(months))
                .build();
    }

    @GetMapping("/top-categories")
    @Operation(summary = "Top danh mục chi tiêu nhiều nhất")
    public ApiResponse<List<AdminTopCategoryResponse>> topCategories(
            @RequestParam(defaultValue = "30") int days,
            @RequestParam(defaultValue = "5") int limit) {
        return ApiResponse.<List<AdminTopCategoryResponse>>builder()
                .code(HttpStatus.OK.value())
                .result(adminDashboardService.topCategories(days, limit))
                .build();
    }

    @GetMapping("/system-health")
    @Operation(summary = "Tình trạng máy chủ, bộ nhớ và kết nối cơ sở dữ liệu")
    public ApiResponse<AdminSystemHealthResponse> systemHealth() {
        return ApiResponse.<AdminSystemHealthResponse>builder()
                .code(HttpStatus.OK.value())
                .result(adminDashboardService.systemHealth())
                .build();
    }
}