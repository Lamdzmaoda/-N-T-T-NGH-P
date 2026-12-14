package org.example.backend.controller.group;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import org.example.backend.dto.ApiResponse;
import org.example.backend.dto.request.group.GroupExpenseRequest;
import org.example.backend.dto.request.group.GroupSettlementRequest;
import org.example.backend.dto.request.group.GroupSettlementReviewRequest;
import org.example.backend.dto.response.group.ExpenseGroupPageResponse;
import org.example.backend.dto.response.group.GroupBalancesResponse;
import org.example.backend.dto.response.group.GroupExpenseResponse;
import org.example.backend.dto.response.group.GroupSettlementResponse;
import org.example.backend.service.group.ExpenseGroupLedgerService;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/groups/{groupId}")
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
@Tag(name = "Expense Group Ledger", description = "Sổ chi tiêu nhóm, chia tiền, công nợ ròng, VietQR và hoàn trả")
public class ExpenseGroupLedgerController {

    ExpenseGroupLedgerService ledgerService;

    @PostMapping("/expenses")
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Tạo khoản chi trong nhóm")
    public ApiResponse<GroupExpenseResponse> createExpense(
            @PathVariable String groupId,
            @RequestBody @Valid GroupExpenseRequest request) {
        return ApiResponse.<GroupExpenseResponse>builder()
                .code(HttpStatus.CREATED.value())
                .result(ledgerService.createExpense(groupId, request))
                .build();
    }

    @GetMapping("/expenses")
    @Operation(summary = "Danh sách khoản chi trong nhóm")
    public ApiResponse<ExpenseGroupPageResponse<GroupExpenseResponse>> listExpenses(
            @PathVariable String groupId,
            @PageableDefault(size = 20) Pageable pageable) {
        return ApiResponse.<ExpenseGroupPageResponse<GroupExpenseResponse>>builder()
                .code(HttpStatus.OK.value())
                .result(ledgerService.listExpenses(groupId, pageable))
                .build();
    }

    @DeleteMapping("/expenses/{expenseId}")
    @Operation(summary = "Hủy khoản chi trong nhóm")
    public ApiResponse<Void> voidExpense(
            @PathVariable String groupId,
            @PathVariable String expenseId) {
        ledgerService.voidExpense(groupId, expenseId);
        return ApiResponse.<Void>builder()
                .code(HttpStatus.OK.value())
                .build();
    }

    @GetMapping("/balances")
    @Operation(summary = "Xem công nợ ròng và gợi ý thanh toán tối ưu kèm VietQR")
    public ApiResponse<GroupBalancesResponse> getBalances(@PathVariable String groupId) {
        return ApiResponse.<GroupBalancesResponse>builder()
                .code(HttpStatus.OK.value())
                .result(ledgerService.getBalances(groupId))
                .build();
    }

    @PostMapping("/settlements")
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Tạo yêu cầu hoàn trả công nợ trong nhóm")
    public ApiResponse<GroupSettlementResponse> createSettlement(
            @PathVariable String groupId,
            @RequestBody @Valid GroupSettlementRequest request) {
        return ApiResponse.<GroupSettlementResponse>builder()
                .code(HttpStatus.CREATED.value())
                .result(ledgerService.createSettlement(groupId, request))
                .build();
    }

    @GetMapping("/settlements")
    @Operation(summary = "Danh sách lịch sử hoàn trả trong nhóm")
    public ApiResponse<ExpenseGroupPageResponse<GroupSettlementResponse>> listSettlements(
            @PathVariable String groupId,
            @PageableDefault(size = 20) Pageable pageable) {
        return ApiResponse.<ExpenseGroupPageResponse<GroupSettlementResponse>>builder()
                .code(HttpStatus.OK.value())
                .result(ledgerService.listSettlements(groupId, pageable))
                .build();
    }

    @PatchMapping("/settlements/{settlementId}")
    @Operation(summary = "Xác nhận, từ chối hoặc hủy khoản hoàn trả (tùy chọn cộng ví khi CONFIRMED)")
    public ApiResponse<GroupSettlementResponse> reviewSettlement(
            @PathVariable String groupId,
            @PathVariable String settlementId,
            @RequestBody @Valid GroupSettlementReviewRequest request) {
        return ApiResponse.<GroupSettlementResponse>builder()
                .code(HttpStatus.OK.value())
                .result(ledgerService.reviewSettlement(groupId, settlementId, request))
                .build();
    }

    @GetMapping("/messages")
    @Operation(summary = "Lịch sử tin nhắn thảo luận trong nhóm")
    public ApiResponse<java.util.List<org.example.backend.dto.response.group.GroupMessageResponse>> listMessages(
            @PathVariable String groupId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "50") int size) {
        return ApiResponse.<java.util.List<org.example.backend.dto.response.group.GroupMessageResponse>>builder()
                .code(HttpStatus.OK.value())
                .result(ledgerService.listMessages(groupId, page, size))
                .build();
    }

    @PostMapping(value = "/messages", consumes = org.springframework.http.MediaType.MULTIPART_FORM_DATA_VALUE)
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Gửi tin nhắn (chữ và/hoặc ảnh) vào nhóm")
    public ApiResponse<org.example.backend.dto.response.group.GroupMessageResponse> sendMessage(
            @PathVariable String groupId,
            @RequestParam(value = "content", required = false) String content,
            @RequestParam(value = "file", required = false) org.springframework.web.multipart.MultipartFile file) {
        return ApiResponse.<org.example.backend.dto.response.group.GroupMessageResponse>builder()
                .code(HttpStatus.CREATED.value())
                .result(ledgerService.sendMessage(groupId, content, file))
                .build();
    }
}