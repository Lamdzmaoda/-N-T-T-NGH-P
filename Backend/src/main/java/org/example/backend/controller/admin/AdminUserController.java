package org.example.backend.controller.admin;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import org.example.backend.dto.ApiResponse;
import org.example.backend.dto.request.admin.AdminUserCreateRequest;
import org.example.backend.dto.request.admin.AdminUserStatusRequest;
import org.example.backend.dto.request.admin.AdminUserUpdateRequest;
import org.example.backend.dto.response.admin.AdminRoleOptionResponse;
import org.example.backend.dto.response.admin.AdminUserResponse;
import org.example.backend.service.admin.AdminUserService;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/admin/users")
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
@Tag(name = "Admin User Management", description = "Quản trị tài khoản người dùng toàn hệ thống")
@PreAuthorize("hasRole('ADMIN')")
public class AdminUserController {

    AdminUserService adminUserService;

    @GetMapping
    @Operation(summary = "Danh sách người dùng có lọc trạng thái và xác thực email")
    public ApiResponse<Page<AdminUserResponse>> getUsers(
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) String role,
            @RequestParam(required = false) Boolean status,
            @RequestParam(required = false) Boolean emailVerified,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate,
            @PageableDefault(size = 10, sort = "create_at", direction = Sort.Direction.DESC) Pageable pageable
    ) {
        return ApiResponse.<Page<AdminUserResponse>>builder()
                .code(HttpStatus.OK.value())
                .result(adminUserService.getUsers(keyword, role, status, emailVerified,
                        startDate, endDate, pageable))
                .build();
    }

    @GetMapping("/roles")
    @Operation(summary = "Danh sách vai trò để chọn khi tạo/cập nhật tài khoản")
    public ApiResponse<List<AdminRoleOptionResponse>> getRoleOptions() {
        return ApiResponse.<List<AdminRoleOptionResponse>>builder()
                .code(HttpStatus.OK.value())
                .result(adminUserService.getRoleOptions())
                .build();
    }

    @GetMapping("/{userId}")
    @Operation(summary = "Chi tiết người dùng")
    public ApiResponse<AdminUserResponse> getUser(@PathVariable String userId) {
        return ApiResponse.<AdminUserResponse>builder()
                .code(HttpStatus.OK.value())
                .result(adminUserService.getUser(userId))
                .build();
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Tạo tài khoản với vai trò tùy chọn và tùy chọn gửi OTP")
    public ApiResponse<AdminUserResponse> createUser(
            @RequestBody @Valid AdminUserCreateRequest request) {
        return ApiResponse.<AdminUserResponse>builder()
                .code(HttpStatus.CREATED.value())
                .result(adminUserService.createUser(request))
                .build();
    }

    @PutMapping("/{userId}")
    @Operation(summary = "Cập nhật thông tin và vai trò người dùng")
    public ApiResponse<AdminUserResponse> updateUser(
            @PathVariable String userId,
            @RequestBody @Valid AdminUserUpdateRequest request) {
        return ApiResponse.<AdminUserResponse>builder()
                .code(HttpStatus.OK.value())
                .result(adminUserService.updateUser(userId, request))
                .build();
    }

    @PatchMapping("/{userId}/status")
    @Operation(summary = "Khóa hoặc mở khóa tài khoản (idempotent)")
    public ApiResponse<AdminUserResponse> updateStatus(
            @PathVariable String userId,
            @RequestBody @Valid AdminUserStatusRequest request) {
        return ApiResponse.<AdminUserResponse>builder()
                .code(HttpStatus.OK.value())
                .result(adminUserService.updateStatus(userId, request.getActive()))
                .build();
    }

    @PostMapping("/{userId}/reset-password")
    @Operation(summary = "Gửi OTP đặt lại mật khẩu cho người dùng")
    public ApiResponse<String> resetPassword(@PathVariable String userId) {
        adminUserService.resetPassword(userId);
        return ApiResponse.<String>builder()
                .code(HttpStatus.OK.value())
                .result("Đã gửi mã OTP đặt lại mật khẩu tới email người dùng")
                .build();
    }
}