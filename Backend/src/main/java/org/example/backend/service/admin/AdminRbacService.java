package org.example.backend.service.admin;

import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import lombok.extern.slf4j.Slf4j;
import org.example.backend.constrant.AuditAction;
import org.example.backend.constrant.PredefinedRole;
import org.example.backend.dto.request.admin.AdminPermissionRequest;
import org.example.backend.dto.request.admin.AdminRoleRequest;
import org.example.backend.dto.request.admin.AdminRoleUpdateRequest;
import org.example.backend.dto.response.admin.AdminPermissionResponse;
import org.example.backend.dto.response.admin.AdminRoleResponse;
import org.example.backend.dto.response.auth.PermissionResponse;
import org.example.backend.entity.RBAC.Permission;
import org.example.backend.entity.RBAC.Role;
import org.example.backend.exception.AppException;
import org.example.backend.exception.ErrorCode;
import org.example.backend.repository.auth.PermissionRepository;
import org.example.backend.repository.auth.RoleRepository;
import org.example.backend.repository.auth.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Comparator;
import java.util.HashSet;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Objects;
import java.util.Set;

@Slf4j
@Service
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class AdminRbacService {

    static final Set<String> SYSTEM_ROLES =
            Set.of(PredefinedRole.ADMIN_ROLE, PredefinedRole.USER_ROLE);

    RoleRepository roleRepository;
    PermissionRepository permissionRepository;
    UserRepository userRepository;
    AuditLogService auditLogService;

    /* ==================== ROLE ==================== */

    @Transactional(readOnly = true)
    public List<AdminRoleResponse> getRoles() {
        return roleRepository.findAllByOrderByNameAsc().stream()
                .map(this::toRoleResponse)
                .toList();
    }

    @Transactional
    public AdminRoleResponse createRole(AdminRoleRequest request) {
        String name = normalize(request.getName());
        if (roleRepository.existsById(name)) {
            throw new AppException(ErrorCode.ROLE_ALREADY_EXISTS);
        }

        Role role = Role.builder()
                .name(name)
                .description(trimToNull(request.getDescription()))
                .permissions(resolvePermissions(request.getPermissions()))
                .build();

        AdminRoleResponse response = toRoleResponse(roleRepository.save(role));

        auditLogService.record(
                AuditAction.ROLE_CREATE,
                "ROLE",
                response.getName(),
                response.getName(),
                "Tạo vai trò " + response.getName()
                        + " với " + response.getPermissions().size() + " quyền");

        return response;
    }

    @Transactional
    public AdminRoleResponse updateRole(String roleName, AdminRoleUpdateRequest request) {
        Role role = roleRepository.findById(roleName)
                .orElseThrow(() -> new AppException(ErrorCode.ROLE_NOT_FOUND));

        if (request.getDescription() != null) {
            role.setDescription(trimToNull(request.getDescription()));
        }
        if (request.getPermissions() != null) {
            role.setPermissions(resolvePermissions(request.getPermissions()));
        }

        AdminRoleResponse response = toRoleResponse(roleRepository.save(role));

        auditLogService.record(
                AuditAction.ROLE_UPDATE,
                "ROLE",
                response.getName(),
                response.getName(),
                "Cập nhật vai trò " + response.getName()
                        + " (" + response.getPermissions().size() + " quyền)");

        return response;
    }

    @Transactional
    public void deleteRole(String roleName) {
        Role role = roleRepository.findById(roleName)
                .orElseThrow(() -> new AppException(ErrorCode.ROLE_NOT_FOUND));

        if (SYSTEM_ROLES.contains(role.getName())) {
            throw new AppException(ErrorCode.SYSTEM_ROLE_PROTECTED);
        }
        if (userRepository.countUsersByRoleName(roleName) > 0) {
            throw new AppException(ErrorCode.ROLE_IN_USE);
        }

        roleRepository.delete(role);

        auditLogService.record(
                AuditAction.ROLE_DELETE,
                "ROLE",
                role.getName(),
                role.getName(),
                "Xóa vai trò " + role.getName());
    }

    /* ==================== PERMISSION ==================== */

    @Transactional(readOnly = true)
    public List<AdminPermissionResponse> getPermissions() {
        return permissionRepository.findAllByOrderByNameAsc().stream()
                .map(this::toPermissionResponse)
                .toList();
    }

    @Transactional
    public AdminPermissionResponse createPermission(AdminPermissionRequest request) {
        String name = normalize(request.getName());
        if (permissionRepository.existsById(name)) {
            throw new AppException(ErrorCode.PERMISSION_ALREADY_EXISTS);
        }

        Permission permission = Permission.builder()
                .name(name)
                .description(trimToNull(request.getDescription()))
                .build();

        AdminPermissionResponse response = toPermissionResponse(permissionRepository.save(permission));

        auditLogService.record(
                AuditAction.PERMISSION_CREATE,
                "PERMISSION",
                response.getName(),
                response.getName(),
                "Tạo quyền " + response.getName());

        return response;
    }

    @Transactional
    public void deletePermission(String permissionName) {
        Permission permission = permissionRepository.findById(permissionName)
                .orElseThrow(() -> new AppException(ErrorCode.PERMISSION_NOT_FOUND));

        if (roleRepository.countRolesUsingPermission(permissionName) > 0) {
            throw new AppException(ErrorCode.PERMISSION_IN_USE);
        }

        permissionRepository.delete(permission);

        auditLogService.record(
                AuditAction.PERMISSION_DELETE,
                "PERMISSION",
                permission.getName(),
                permission.getName(),
                "Xóa quyền " + permission.getName());
    }

    /* ==================== HELPERS ==================== */

    private Set<Permission> resolvePermissions(Set<String> names) {
        if (names == null || names.isEmpty()) {
            return new HashSet<>();
        }

        Set<String> requested = new HashSet<>();
        for (String raw : names) {
            if (raw != null && !raw.isBlank()) {
                requested.add(raw.trim());
            }
        }
        if (requested.isEmpty()) {
            return new HashSet<>();
        }

        List<Permission> found = permissionRepository.findAllById(requested);
        if (found.size() != requested.size()) {
            throw new AppException(ErrorCode.PERMISSION_NOT_FOUND);
        }
        return new HashSet<>(found);
    }

    private String normalize(String raw) {
        if (raw == null || raw.isBlank()) {
            throw new AppException(ErrorCode.INVALID_KEY);
        }
        return raw.trim().toUpperCase(Locale.ROOT);
    }

    private String trimToNull(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }

    private AdminRoleResponse toRoleResponse(Role role) {
        Set<PermissionResponse> permissions = new LinkedHashSet<>();
        if (role.getPermissions() != null) {
            role.getPermissions().stream()
                    .filter(Objects::nonNull)
                    .sorted(Comparator.comparing(Permission::getName))
                    .forEach(permission -> permissions.add(PermissionResponse.builder()
                            .name(permission.getName())
                            .description(permission.getDescription())
                            .build()));
        }

        return AdminRoleResponse.builder()
                .name(role.getName())
                .description(role.getDescription())
                .permissions(permissions)
                .userCount(userRepository.countUsersByRoleName(role.getName()))
                .create_at(role.getCreate_at())
                .update_at(role.getUpdate_at())
                .build();
    }

    private AdminPermissionResponse toPermissionResponse(Permission permission) {
        return AdminPermissionResponse.builder()
                .name(permission.getName())
                .description(permission.getDescription())
                .roleCount(roleRepository.countRolesUsingPermission(permission.getName()))
                .create_at(permission.getCreate_at())
                .update_at(permission.getUpdate_at())
                .build();
    }
}
