package org.example.backend.controller.recurring;

import jakarta.validation.Valid;
import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import org.example.backend.dto.ApiResponse;
import org.example.backend.dto.request.recurring.RecurringTransactionRequest;
import org.example.backend.dto.response.recurring.RecurringTransactionResponse;
import org.example.backend.service.recurring.RecurringTransactionService;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/recurring-transactions")
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class RecurringTransactionController {

    RecurringTransactionService recurringTransactionService;

    @PostMapping
    public ApiResponse<RecurringTransactionResponse> create(@RequestBody @Valid RecurringTransactionRequest request) {
        return ApiResponse.<RecurringTransactionResponse>builder()
                .result(recurringTransactionService.create(request))
                .build();
    }

    @GetMapping
    public ApiResponse<List<RecurringTransactionResponse>> getMySchedules() {
        return ApiResponse.<List<RecurringTransactionResponse>>builder()
                .result(recurringTransactionService.getMySchedules())
                .build();
    }

    @PutMapping("/{id}")
    public ApiResponse<RecurringTransactionResponse> update(@PathVariable String id,
                                                            @RequestBody @Valid RecurringTransactionRequest request) {
        return ApiResponse.<RecurringTransactionResponse>builder()
                .result(recurringTransactionService.update(id, request))
                .build();
    }

    @PutMapping("/{id}/toggle")
    public ApiResponse<RecurringTransactionResponse> toggle(@PathVariable String id) {
        return ApiResponse.<RecurringTransactionResponse>builder()
                .result(recurringTransactionService.toggle(id))
                .build();
    }

    @PutMapping("/{id}/skip-next")
    public ApiResponse<RecurringTransactionResponse> skipNext(@PathVariable String id) {
        return ApiResponse.<RecurringTransactionResponse>builder()
                .result(recurringTransactionService.skipNext(id))
                .build();
    }

    @DeleteMapping("/{id}")
    public ApiResponse<Void> delete(@PathVariable String id) {
        recurringTransactionService.delete(id);
        return ApiResponse.<Void>builder()
                .message("Đã xoá lịch giao dịch định kỳ")
                .build();
    }

    @GetMapping("/trash")
    public ApiResponse<List<RecurringTransactionResponse>> getTrash() {
        return ApiResponse.<List<RecurringTransactionResponse>>builder()
                .result(recurringTransactionService.getTrash())
                .build();
    }

    @PutMapping("/trash/{id}/restore")
    public ApiResponse<RecurringTransactionResponse> restore(@PathVariable String id) {
        return ApiResponse.<RecurringTransactionResponse>builder()
                .result(recurringTransactionService.restore(id))
                .build();
    }

    @DeleteMapping("/trash/{id}")
    public ApiResponse<Void> permanentDelete(@PathVariable String id) {
        recurringTransactionService.permanentDelete(id);
        return ApiResponse.<Void>builder()
                .message("Đã xoá vĩnh viễn lịch giao dịch định kỳ")
                .build();
    }
}