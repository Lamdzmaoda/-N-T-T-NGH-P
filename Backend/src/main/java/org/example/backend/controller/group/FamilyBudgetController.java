package org.example.backend.controller.group;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import org.example.backend.dto.ApiResponse;
import org.example.backend.dto.request.group.FamilyBudgetRequest;
import org.example.backend.dto.response.group.FamilyBudgetResponse;
import org.example.backend.service.group.FamilyBudgetService;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/groups/{groupId}/family/budgets")
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
@Tag(name = "Family Budget", description = "Ngân sách gia đình theo tháng")
public class FamilyBudgetController {
    FamilyBudgetService familyBudgetService;

    @GetMapping
    @Operation(summary = "Xem hạn mức và mức chi từng danh mục")
    public ApiResponse<List<FamilyBudgetResponse>> list(
            @PathVariable("groupId") String groupId,
            @RequestParam("month") String month) {
        return ApiResponse.<List<FamilyBudgetResponse>>builder()
                .code(HttpStatus.OK.value())
                .result(familyBudgetService.list(groupId, month))
                .build();
    }

    @PutMapping("/{month}/{category}")
    @Operation(summary = "Đặt hoặc cập nhật hạn mức của một danh mục")
    public ApiResponse<FamilyBudgetResponse> put(
            @PathVariable("groupId") String groupId,
            @PathVariable("month") String month,
            @PathVariable("category") String category,
            @RequestBody @Valid FamilyBudgetRequest request) {
        return ApiResponse.<FamilyBudgetResponse>builder()
                .code(HttpStatus.OK.value())
                .result(familyBudgetService.put(groupId, month, category, request))
                .build();
    }

    @DeleteMapping("/{month}/{category}")
    @Operation(summary = "Gỡ hạn mức và giữ nguyên các khoản chi")
    public ApiResponse<Void> remove(
            @PathVariable("groupId") String groupId,
            @PathVariable("month") String month,
            @PathVariable("category") String category,
            @RequestParam("budgetId") String budgetId,
            @RequestParam("version") long version) {
        familyBudgetService.remove(groupId, month, category, budgetId, version);
        return ApiResponse.<Void>builder()
                .code(HttpStatus.OK.value())
                .build();
    }
}
