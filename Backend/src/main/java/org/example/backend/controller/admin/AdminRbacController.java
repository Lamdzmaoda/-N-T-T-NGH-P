package org.example.backend.controller.admin;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import org.example.backend.dto.ApiResponse;
import org.example.backend.dto.request.admin.AdminPermissionRequest;
import org.example.backend.dto.request.admin.AdminRoleRequest;
import org.example.backend.dto.request.admin.AdminRoleUpdateRequest;
import org.example.backend.dto.response.admin.AdminPermissionResponse;
import org.example.backend.dto.response.admin.AdminRoleResponse;
import org.example.backend.service.admin.AdminRbacService;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/admin")
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
@Tag(name = "Admin RBAC", description = "Quản trị vai trò và quyền toàn hệ thống")
@PreAuthorize("hasRole('ADMIN')")
public class AdminRbacController {

    AdminRbacService adminRbacService;

    @GetMapping("/roles")
    @Operation(summary = "Danh sách vai trò kèm số người dùng và quyền")
    public ApiResponse<List<AdminRoleResponse>> getRoles() {
        return ApiResponse.<List<AdminRoleResponse>>builder()
                .code(HttpStatus.OK.value())
                .result(adminRbacService.getRoles())
                .build();
    }

    @PostMapping("/roles")
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Tạo vai trò mới")
    public ApiResponse<AdminRoleResponse> createRole(
            @RequestBody @Valid AdminRoleRequest request) {
        return ApiResponse.<AdminRoleResponse>builder()
                .code(HttpStatus.CREATED.value())
                .result(adminRbacService.createRole(request))
                .build();
    }

    @PutMapping("/roles/{roleName}")
    @Operation(summary = "Cập nhật mô tả và danh sách quyền của vai trò")
    public ApiResponse<AdminRoleResponse> updateRole(
            @PathVariable String roleName,
            @RequestBody @Valid AdminRoleUpdateRequest request) {
        return ApiResponse.<AdminRoleResponse>builder()
                .code(HttpStatus.OK.value())
                .result(adminRbacService.updateRole(roleName, request))
                .build();
    }

    @DeleteMapping("/roles/{roleName}")
    @Operation(summary = "Xóa vai trò (chặn vai trò hệ thống và vai trò đang dùng)")
    public ApiResponse<Void> deleteRole(@PathVariable String roleName) {
        adminRbacService.deleteRole(roleName);
        return ApiResponse.<Void>builder()
                .code(HttpStatus.OK.value())
                .message("Đã xóa vai trò " + roleName)
                .build();
    }

    @GetMapping("/permissions")
    @Operation(summary = "Danh sách quyền kèm số vai trò đang dùng")
    public ApiResponse<List<AdminPermissionResponse>> getPermissions() {
        return ApiResponse.<List<AdminPermissionResponse>>builder()
                .code(HttpStatus.OK.value())
                .result(adminRbacService.getPermissions())
                .build();
    }

    @PostMapping("/permissions")
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Tạo quyền mới")
    public ApiResponse<AdminPermissionResponse> createPermission(
            @RequestBody @Valid AdminPermissionRequest request) {
        return ApiResponse.<AdminPermissionResponse>builder()
                .code(HttpStatus.CREATED.value())
                .result(adminRbacService.createPermission(request))
                .build();
    }

    @DeleteMapping("/permissions/{permissionName}")
    @Operation(summary = "Xóa quyền chưa được gán cho vai trò nào")
    public ApiResponse<Void> deletePermission(@PathVariable String permissionName) {
        adminRbacService.deletePermission(permissionName);
        return ApiResponse.<Void>builder()
                .code(HttpStatus.OK.value())
                .message("Đã xóa quyền " + permissionName)
                .build();
    }
}
