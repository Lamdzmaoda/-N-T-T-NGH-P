package org.example.backend.controller.group;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import org.example.backend.dto.ApiResponse;
import org.example.backend.dto.request.group.FamilyShareRequest;
import org.example.backend.dto.response.group.ExpenseGroupPageResponse;
import org.example.backend.dto.response.group.FamilyExpenseResponse;
import org.example.backend.dto.response.group.FamilyShareResponse;
import org.example.backend.dto.response.group.FamilySummaryResponse;
import org.example.backend.service.group.FamilyFinanceService;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/groups/{groupId}/family")
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
@Tag(name = "Family Finance", description = "Chia sẻ khoản chi và báo cáo gia đình")
public class FamilyFinanceController {
    FamilyFinanceService familyFinanceService;

    @GetMapping("/shares/{transactionId}")
    @Operation(summary = "Xem trạng thái chia sẻ khoản chi của tôi")
    public ApiResponse<FamilyShareResponse> getShare(
            @PathVariable("groupId") String groupId,
            @PathVariable("transactionId") String transactionId) {
        return ApiResponse.<FamilyShareResponse>builder()
                .code(HttpStatus.OK.value())
                .result(familyFinanceService.getShare(groupId, transactionId))
                .build();
    }

    @PutMapping("/shares/{transactionId}")
    @Operation(summary = "Chia sẻ khoản chi hoặc thay đổi danh mục gia đình")
    public ApiResponse<FamilyShareResponse> share(
            @PathVariable("groupId") String groupId,
            @PathVariable("transactionId") String transactionId,
            @RequestBody @Valid FamilyShareRequest request) {
        return ApiResponse.<FamilyShareResponse>builder()
                .code(HttpStatus.OK.value())
                .result(familyFinanceService.share(groupId, transactionId, request))
                .build();
    }

    @DeleteMapping("/shares/{transactionId}")
    @Operation(summary = "Ngừng chia sẻ khoản chi của tôi")
    public ApiResponse<Void> revoke(
            @PathVariable("groupId") String groupId,
            @PathVariable("transactionId") String transactionId) {
        familyFinanceService.revoke(groupId, transactionId);
        return ApiResponse.<Void>builder()
                .code(HttpStatus.OK.value())
                .build();
    }

    @GetMapping("/expenses")
    @Operation(summary = "Xem lịch sử chi tiêu chung theo tháng")
    public ApiResponse<ExpenseGroupPageResponse<FamilyExpenseResponse>> history(
            @PathVariable("groupId") String groupId,
            @RequestParam("month") String month,
            @PageableDefault(size = 10) Pageable pageable) {
        return ApiResponse.<ExpenseGroupPageResponse<FamilyExpenseResponse>>builder()
                .code(HttpStatus.OK.value())
                .result(familyFinanceService.history(groupId, month, pageable))
                .build();
    }

    @GetMapping("/summary")
    @Operation(summary = "Xem tổng quan gia đình theo tháng")
    public ApiResponse<FamilySummaryResponse> summary(
            @PathVariable("groupId") String groupId,
            @RequestParam("month") String month) {
        return ApiResponse.<FamilySummaryResponse>builder()
                .code(HttpStatus.OK.value())
                .result(familyFinanceService.summary(groupId, month))
                .build();
    }
}