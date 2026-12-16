package org.example.backend.configuration;

import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import lombok.experimental.NonFinal;
import org.example.backend.constrant.CategoryDefault;
import org.example.backend.constrant.PredefinedRole;
import org.example.backend.entity.Category;
import org.example.backend.entity.RBAC.Permission;
import org.example.backend.entity.RBAC.Role;
import org.example.backend.entity.User.ProfileUser;
import org.example.backend.entity.User.User;
import org.example.backend.repository.auth.PermissionRepository;
import org.example.backend.repository.auth.RoleRepository;
import org.example.backend.repository.auth.UserRepository;
import org.example.backend.repository.categories.CategoryRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.HashSet;
import java.util.Set;

@Configuration
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class ApplicationInitConfig {

    PasswordEncoder passwordEncoder;
    CategoryRepository categoryRepository;

    @NonFinal
    @Value("${ADMIN_USERNAME:admin}")
    String adminUsername;

    @NonFinal
    @Value("${ADMIN_PASSWORD:admin}")
    String adminPassword;

    @NonFinal
    @Value("${ADMIN_EMAIL:admin@example.com}")
    String adminEmail;

    private static final String[][] DEFAULT_PERMISSIONS = {
            {"USER_VIEW", "Xem danh sách người dùng"},
            {"USER_CREATE", "Tạo tài khoản người dùng"},
            {"USER_UPDATE", "Cập nhật thông tin người dùng"},
            {"USER_LOCK", "Khóa / mở khóa tài khoản"},
            {"USER_RESET_PASSWORD", "Gửi OTP đặt lại mật khẩu"},
            {"ROLE_VIEW", "Xem vai trò và quyền"},
            {"ROLE_MANAGE", "Tạo, sửa, xóa vai trò và quyền"},
            {"CATEGORY_MANAGE", "Quản lý danh mục hệ thống"},
            {"TRANSACTION_VIEW_ALL", "Xem giao dịch toàn hệ thống"},
            {"AUDIT_VIEW", "Xem nhật ký hoạt động"},
            {"SYSTEM_SETTINGS", "Thay đổi cấu hình hệ thống"},
            {"CONTENT_MANAGE", "Quản lý bài viết và liên hệ"},
    };

    @Bean
    ApplicationRunner applicationRunner(UserRepository userRepository,
                                        RoleRepository roleRepository,
                                        PermissionRepository permissionRepository) {
        return args -> {
            Role userRole = roleRepository.findById(PredefinedRole.USER_ROLE)
                    .orElseGet(() -> roleRepository.save(Role.builder()
                            .name(PredefinedRole.USER_ROLE)
                            .description("User role")
                            .build()));

            Role adminRole = roleRepository.findById(PredefinedRole.ADMIN_ROLE)
                    .orElseGet(() -> roleRepository.save(Role.builder()
                            .name(PredefinedRole.ADMIN_ROLE)
                            .description("Admin role")
                            .build()));

            Set<Permission> adminPermissions = new HashSet<>();
            for (String[] item : DEFAULT_PERMISSIONS) {
                Permission permission = permissionRepository.findById(item[0])
                        .orElseGet(() -> permissionRepository.save(Permission.builder()
                                .name(item[0])
                                .description(item[1])
                                .build()));
                adminPermissions.add(permission);
            }

            Set<Permission> currentPermissions =
                    new HashSet<>(roleRepository.findPermissionsByRoleName(adminRole.getName()));

            if (!currentPermissions.containsAll(adminPermissions)) {
                currentPermissions.addAll(adminPermissions);
                adminRole.setPermissions(currentPermissions);
                roleRepository.save(adminRole);
            }

            User admin = userRepository.findWithProfileAndRolesByUsername(adminUsername)
                    .orElseGet(() -> {
                        User created = User.builder()
                                .username(adminUsername)
                                .password(passwordEncoder.encode(adminPassword))
                                .email(adminEmail)
                                .full_name("Quản trị viên")
                                .isActive(true)
                                .isEmailVerified(true)
                                .provider("NORMAL")
                                .roles(new HashSet<>(Set.of(adminRole, userRole)))
                                .build();

                        created.setProfile(ProfileUser.builder()
                                .user(created)
                                .bio("")
                                .avatar_url("")
                                .build());

                        return userRepository.save(created);
                    });

            boolean changed = false;

            if (!Boolean.TRUE.equals(admin.getIsEmailVerified())) {
                admin.setIsEmailVerified(true);
                changed = true;
            }

            if (!Boolean.TRUE.equals(admin.getIsActive())) {
                admin.setIsActive(true);
                changed = true;
            }

            Set<Role> roles = admin.getRoles() == null
                    ? new HashSet<>()
                    : new HashSet<>(admin.getRoles());

            if (roles.stream().noneMatch(role -> PredefinedRole.ADMIN_ROLE.equals(role.getName()))) {
                roles.add(adminRole);
                admin.setRoles(roles);
                changed = true;
            }

            if (roles.stream().noneMatch(role -> PredefinedRole.USER_ROLE.equals(role.getName()))) {
                roles.add(userRole);
                admin.setRoles(roles);
                changed = true;
            }

            if (admin.getProfile() == null) {
                admin.setProfile(ProfileUser.builder()
                        .user(admin)
                        .bio("")
                        .avatar_url("")
                        .build());
                changed = true;
            }

            if (changed) {
                userRepository.save(admin);
            }

            for (Category cat : CategoryDefault.defaultCategories) {
                if (!categoryRepository.existsByIsDefaultTrueAndNameIgnoreCase(cat.getName())) {
                    categoryRepository.save(Category.builder()
                            .name(cat.getName())
                            .type(cat.getType())
                            .icon(cat.getIcon())
                            .color(cat.getColor())
                            .isDefault(true)
                            .build());
                }
            }
        };
    }
}