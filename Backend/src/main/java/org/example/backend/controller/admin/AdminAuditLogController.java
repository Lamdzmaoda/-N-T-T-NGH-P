package org.example.backend.controller.admin;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import org.example.backend.dto.ApiResponse;
import org.example.backend.dto.response.admin.AdminAuditLogFilterOptionsResponse;
import org.example.backend.dto.response.admin.AdminAuditLogResponse;
import org.example.backend.service.admin.AuditLogService;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;

@RestController
@RequestMapping("/admin/audit-logs")
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
@Tag(name = "Admin Audit Log", description = "Nhật ký hành động của quản trị viên")
@PreAuthorize("hasRole('ADMIN')")
public class AdminAuditLogController {

    AuditLogService auditLogService;

    @GetMapping
    @Operation(summary = "Danh sách nhật ký hoạt động có lọc")
    public ApiResponse<Page<AdminAuditLogResponse>> getLogs(
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) String action,
            @RequestParam(required = false) String targetType,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate,
            @PageableDefault(size = 20, sort = "create_at", direction = Sort.Direction.DESC) Pageable pageable
    ) {
        return ApiResponse.<Page<AdminAuditLogResponse>>builder()
                .code(HttpStatus.OK.value())
                .result(auditLogService.search(keyword, action, targetType, startDate, endDate, pageable))
                .build();
    }

    @GetMapping("/filters")
    @Operation(summary = "Danh sách hành động và loại đối tượng để dựng bộ lọc")
    public ApiResponse<AdminAuditLogFilterOptionsResponse> getFilterOptions() {
        return ApiResponse.<AdminAuditLogFilterOptionsResponse>builder()
                .code(HttpStatus.OK.value())
                .result(auditLogService.getFilterOptions())
                .build();
    }

    @GetMapping("/{auditLogId}")
    @Operation(summary = "Chi tiết một bản ghi nhật ký")
    public ApiResponse<AdminAuditLogResponse> getLog(@PathVariable String auditLogId) {
        return ApiResponse.<AdminAuditLogResponse>builder()
                .code(HttpStatus.OK.value())
                .result(auditLogService.get(auditLogId))
                .build();
    }
}
