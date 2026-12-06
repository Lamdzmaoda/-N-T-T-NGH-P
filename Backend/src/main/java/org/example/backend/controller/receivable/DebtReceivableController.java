package org.example.backend.controller.receivable;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import org.example.backend.dto.ApiResponse;
import org.example.backend.dto.request.receivable.DebtReceivableRepaymentRequest;
import org.example.backend.dto.request.receivable.DebtReceivableRequest;
import org.example.backend.dto.request.receivable.DebtReceivableUpdateRequest;
import org.example.backend.dto.response.receivable.DebtReceivableDetailResponse;
import org.example.backend.dto.response.receivable.DebtReceivableRepaymentResponse;
import org.example.backend.dto.response.receivable.DebtReceivableResponse;
import org.example.backend.dto.response.receivable.DebtReceivableSummaryResponse;
import org.example.backend.enums.ReceivableStatus;
import org.example.backend.service.receivable.DebtReceivableService;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/debtReceivable")
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
@Tag(name = "Receivable Management", description = "Quản lý khoản cho vay / phải thu (bạn bè, người thân) — không lãi suất")
public class DebtReceivableController {

    DebtReceivableService debtReceivableService;

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Tạo khoản cho vay mới")
    public ApiResponse<DebtReceivableResponse> createReceivable(@RequestBody @Valid DebtReceivableRequest request) {
        return ApiResponse.<DebtReceivableResponse>builder()
                .code(HttpStatus.CREATED.value())
                .result(debtReceivableService.createReceivable(request))
                .build();
    }

    @GetMapping("/summary")
    @Operation(summary = "Tổng quan số còn phải thu")
    public ApiResponse<DebtReceivableSummaryResponse> getSummary() {
        return ApiResponse.<DebtReceivableSummaryResponse>builder()
                .code(HttpStatus.OK.value())
                .result(debtReceivableService.getSummary())
                .build();
    }

    @GetMapping
    @Operation(summary = "Danh sách khoản cho vay (lọc theo trạng thái, từ khóa)")
    public ApiResponse<List<DebtReceivableResponse>> getMyReceivables(
            @RequestParam(required = false) ReceivableStatus status,
            @RequestParam(required = false) String search) {
        return ApiResponse.<List<DebtReceivableResponse>>builder()
                .code(HttpStatus.OK.value())
                .result(debtReceivableService.getMyReceivables(status, search))
                .build();
    }

    @GetMapping("/{id}")
    @Operation(summary = "Chi tiết khoản cho vay kèm lịch sử thu hồi")
    public ApiResponse<DebtReceivableDetailResponse> getReceivableById(@PathVariable String id) {
        return ApiResponse.<DebtReceivableDetailResponse>builder()
                .code(HttpStatus.OK.value())
                .result(debtReceivableService.getReceivableDetail(id))
                .build();
    }

    @PutMapping("/{id}")
    @Operation(summary = "Cập nhật thông tin khoản cho vay")
    public ApiResponse<DebtReceivableResponse> updateReceivable(
            @PathVariable String id,
            @RequestBody @Valid DebtReceivableUpdateRequest request) {
        return ApiResponse.<DebtReceivableResponse>builder()
                .code(HttpStatus.OK.value())
                .result(debtReceivableService.updateReceivable(id, request))
                .build();
    }

    @PostMapping("/{id}/repayments")
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Ghi nhận thu hồi tiền cho vay")
    public ApiResponse<DebtReceivableRepaymentResponse> recordRepayment(
            @PathVariable String id,
            @RequestBody @Valid DebtReceivableRepaymentRequest request) {
        return ApiResponse.<DebtReceivableRepaymentResponse>builder()
                .code(HttpStatus.CREATED.value())
                .result(debtReceivableService.recordRepayment(id, request))
                .build();
    }

    @DeleteMapping("/{id}")
    @Operation(summary = "Xóa mềm khoản cho vay")
    public ApiResponse<Void> deleteReceivable(@PathVariable String id) {
        debtReceivableService.deleteReceivable(id);
        return ApiResponse.<Void>builder()
                .code(HttpStatus.OK.value())
                .build();
    }
}