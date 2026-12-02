package org.example.backend.controller.debt;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import org.example.backend.dto.ApiResponse;
import org.example.backend.dto.request.debt.DebtLoanRequest;
import org.example.backend.dto.request.debt.DebtLoanUpdateRequest;
import org.example.backend.dto.request.debt.DebtRepaymentRequest;
import org.example.backend.dto.response.debt.DebtLoanDetailResponse;
import org.example.backend.dto.response.debt.DebtLoanResponse;
import org.example.backend.dto.response.debt.DebtLoanSummaryResponse;
import org.example.backend.dto.response.debt.DebtRepaymentResponse;
import org.example.backend.enums.DebtLoanStatus;
import org.example.backend.enums.DebtLoanType;
import org.example.backend.service.debt.DebtLoanService;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/debtLoan")
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
@Tag(name = "Debt & Credit Management", description = "Quản lý Khoản vay, Thẻ tín dụng, Lãi suất, VietQR và đồng bộ Ví giao dịch")
public class DebtLoanController {

    DebtLoanService debtLoanService;

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Tạo khoản vay / hạn mức tín dụng mới")
    public ApiResponse<DebtLoanResponse> createDebtLoan(@RequestBody @Valid DebtLoanRequest request) {
        return ApiResponse.<DebtLoanResponse>builder()
                .code(HttpStatus.CREATED.value())
                .message("Tạo khoản vay thành công")
                .result(debtLoanService.createDebtLoan(request))
                .build();
    }

    @GetMapping("/summary")
    @Operation(summary = "Tổng quan dư nợ, hạn mức khả dụng và lãi dự kiến/tháng")
    public ApiResponse<DebtLoanSummaryResponse> getSummary() {
        return ApiResponse.<DebtLoanSummaryResponse>builder()
                .code(HttpStatus.OK.value())
                .result(debtLoanService.getSummary())
                .build();
    }

    @GetMapping
    @Operation(summary = "Danh sách khoản vay / tín dụng (lọc theo loại, trạng thái, từ khóa)")
    public ApiResponse<List<DebtLoanResponse>> getMyDebtLoans(
            @RequestParam(required = false) DebtLoanType type,
            @RequestParam(required = false) DebtLoanStatus status,
            @RequestParam(required = false) String search) {
        return ApiResponse.<List<DebtLoanResponse>>builder()
                .code(HttpStatus.OK.value())
                .result(debtLoanService.getMyDebtLoans(type, status, search))
                .build();
    }

    @GetMapping("/{id}")
    @Operation(summary = "Chi tiết khoản vay kèm lịch sử trả gốc/lãi và VietQR")
    public ApiResponse<DebtLoanDetailResponse> getDebtLoanById(@PathVariable String id) {
        return ApiResponse.<DebtLoanDetailResponse>builder()
                .code(HttpStatus.OK.value())
                .result(debtLoanService.getDebtLoanDetail(id))
                .build();
    }

    @PutMapping("/{id}")
    @Operation(summary = "Cập nhật thông tin khoản vay, hạn mức, lãi suất, VietQR")
    public ApiResponse<DebtLoanResponse> updateDebtLoan(
            @PathVariable String id,
            @RequestBody @Valid DebtLoanUpdateRequest request) {
        return ApiResponse.<DebtLoanResponse>builder()
                .code(HttpStatus.OK.value())
                .message("Cập nhật khoản vay thành công")
                .result(debtLoanService.updateDebtLoan(id, request))
                .build();
    }

    @PostMapping("/{id}/repayments")
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Ghi nhận trả nợ (tách Gốc & Lãi, tự động trừ Ví thanh toán)")
    public ApiResponse<DebtRepaymentResponse> recordRepayment(
            @PathVariable String id,
            @RequestBody @Valid DebtRepaymentRequest request) {
        return ApiResponse.<DebtRepaymentResponse>builder()
                .code(HttpStatus.CREATED.value())
                .message("Ghi nhận trả nợ thành công")
                .result(debtLoanService.recordRepayment(id, request))
                .build();
    }

    @DeleteMapping("/{id}")
    @Operation(summary = "Xóa mềm khoản vay và ẩn ví tín dụng liên kết")
    public ApiResponse<Void> deleteDebtLoan(@PathVariable String id) {
        debtLoanService.deleteDebtLoan(id);
        return ApiResponse.<Void>builder()
                .code(HttpStatus.OK.value())
                .message("Xóa khoản vay thành công")
                .build();
    }
}