package org.example.backend.service.admin;

import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import lombok.extern.slf4j.Slf4j;
import org.example.backend.constrant.AuditAction;
import org.example.backend.constrant.PredefinedRole;
import org.example.backend.dto.request.admin.AdminUserCreateRequest;
import org.example.backend.dto.request.admin.AdminUserUpdateRequest;
import org.example.backend.dto.response.admin.AdminRoleOptionResponse;
import org.example.backend.dto.response.admin.AdminUserResponse;
import org.example.backend.dto.response.auth.RoleResponse;
import org.example.backend.entity.RBAC.Role;
import org.example.backend.entity.User.EmailVerification;
import org.example.backend.entity.User.ProfileUser;
import org.example.backend.entity.User.User;
import org.example.backend.exception.AppException;
import org.example.backend.exception.ErrorCode;
import org.example.backend.repository.auth.EmailVerificationRepository;
import org.example.backend.repository.auth.RoleRepository;
import org.example.backend.repository.auth.UserRepository;
import org.example.backend.service.auth.AuthenticationService;
import org.example.backend.service.email.EmailService;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.HashSet;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Random;
import java.util.Set;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class AdminUserService {

    UserRepository userRepository;
    RoleRepository roleRepository;
    EmailVerificationRepository emailVerificationRepository;
    PasswordEncoder passwordEncoder;
    EmailService emailService;
    AuthenticationService authenticationService;
    AuditLogService auditLogService;

    @Transactional(readOnly = true)
    public Page<AdminUserResponse> getUsers(
            String keyword,
            String role,
            Boolean status,
            Boolean emailVerified,
            LocalDate startDate,
            LocalDate endDate,
            Pageable pageable
    ) {
        LocalDateTime start = startDate != null ? startDate.atStartOfDay() : null;
        LocalDateTime end = endDate != null ? endDate.atTime(LocalTime.MAX) : null;

        return userRepository.findUsersForAdmin(keyword, role, status, emailVerified, start, end, pageable)
                .map(this::toResponse);
    }

    @Transactional(readOnly = true)
    public AdminUserResponse getUser(String userId) {
        return toResponse(findUser(userId));
    }

    @Transactional(readOnly = true)
    public List<AdminRoleOptionResponse> getRoleOptions() {
        return roleRepository.findAll(Sort.by(Sort.Direction.ASC, "name")).stream()
                .map(role -> AdminRoleOptionResponse.builder()
                        .name(role.getName())
                        .description(role.getDescription())
                        .build())
                .toList();
    }

    @Transactional
    public AdminUserResponse createUser(AdminUserCreateRequest request) {
        if (userRepository.existsByUsername(request.getUsername())) {
            throw new AppException(ErrorCode.USER_EXISTED);
        }
        if (userRepository.existsByEmail(request.getEmail())) {
            throw new AppException(ErrorCode.EMAIL_EXISTED);
        }

        User user = User.builder()
                .username(request.getUsername().trim())
                .email(request.getEmail().trim())
                .password(passwordEncoder.encode(request.getPassword()))
                .phone(request.getPhone())
                .dob(request.getDob())
                .full_name(request.getFull_name())
                .provider("NORMAL")
                .isActive(true)
                .isEmailVerified(!request.isSendVerificationEmail())
                .roles(resolveRoles(request.getRoles()))
                .build();

        user.setProfile(ProfileUser.builder()
                .user(user)
                .bio("")
                .avatar_url("")
                .build());

        User saved = userRepository.save(user);

        if (request.isSendVerificationEmail()) {
            sendOtp(saved.getEmail());
        }

        auditLogService.record(
                AuditAction.USER_CREATE,
                "USER",
                saved.getId(),
                saved.getEmail(),
                "Tạo tài khoản " + saved.getEmail()
                        + " với vai trò " + joinRoleNames(saved.getRoles())
                        + (request.isSendVerificationEmail()
                        ? ", đã gửi OTP xác thực email"
                        : ", bỏ qua xác thực email"));

        return toResponse(saved);
    }

    @Transactional
    public AdminUserResponse updateUser(String userId, AdminUserUpdateRequest request) {
        User user = findUser(userId);

        if (request.getPhone() != null) {
            user.setPhone(request.getPhone());
        }
        if (request.getDob() != null) {
            user.setDob(request.getDob());
        }
        if (request.getFull_name() != null) {
            user.setFull_name(request.getFull_name());
        }

        ProfileUser profile = user.getProfile();
        if (profile == null) {
            profile = ProfileUser.builder().user(user).build();
            user.setProfile(profile);
        }
        if (request.getBio() != null) {
            profile.setBio(request.getBio());
        }

        if (request.getRoles() != null && !request.getRoles().isEmpty()) {
            Set<Role> newRoles = resolveRoles(request.getRoles());
            boolean stillAdmin = hasRoleName(newRoles, PredefinedRole.ADMIN_ROLE);

            if (hasRoleName(user.getRoles(), PredefinedRole.ADMIN_ROLE) && !stillAdmin) {
                ensureNotLastAdmin(user);
            }
            user.setRoles(newRoles);
        }

        if (request.getEmailVerified() != null) {
            user.setIsEmailVerified(request.getEmailVerified());
        }

        User saved = userRepository.save(user);

        auditLogService.record(
                AuditAction.USER_UPDATE,
                "USER",
                saved.getId(),
                saved.getEmail(),
                "Cập nhật tài khoản " + saved.getEmail()
                        + ", vai trò: " + joinRoleNames(saved.getRoles())
                        + (request.getEmailVerified() != null
                        ? ", xác thực email = " + request.getEmailVerified()
                        : ""));

        return toResponse(saved);
    }

    @Transactional
    public AdminUserResponse updateStatus(String userId, boolean active) {
        User user = findUser(userId);

        if (Boolean.valueOf(active).equals(user.getIsActive())) {
            return toResponse(user);
        }

        if (!active) {
            ensureNotSelf(user);
            if (hasRoleName(user.getRoles(), PredefinedRole.ADMIN_ROLE)) {
                ensureNotLastAdmin(user);
            }
        }

        user.setIsActive(active);
        User saved = userRepository.save(user);

        auditLogService.record(
                active ? AuditAction.USER_UNLOCK : AuditAction.USER_LOCK,
                "USER",
                saved.getId(),
                saved.getEmail(),
                (active ? "Mở khóa tài khoản " : "Khóa tài khoản ") + saved.getEmail());

        return toResponse(saved);
    }

    /**
     * Gửi OTP đặt lại mật khẩu. Người dùng nhập OTP này tại trang Quên mật khẩu
     * (dùng chung bảng EmailVerification với luồng đăng ký).
     */
    @Transactional
    public void resetPassword(String userId) {
        User user = findUser(userId);

        if ("GOOGLE".equalsIgnoreCase(user.getProvider())
                || user.getPassword() == null
                || user.getPassword().isBlank()) {
            throw new AppException(ErrorCode.GOOGLE_ACCOUNT_NO_PASSWORD);
        }

        sendOtp(user.getEmail());

        auditLogService.record(
                AuditAction.USER_RESET_PASSWORD,
                "USER",
                user.getId(),
                user.getEmail(),
                "Gửi OTP đặt lại mật khẩu tới " + user.getEmail());
    }

    private User findUser(String userId) {
        return userRepository.findById(userId)
                .orElseThrow(() -> new AppException(ErrorCode.USER_NOT_EXISTED));
    }

    private Set<Role> resolveRoles(Set<String> roleNames) {
        Set<String> requested = (roleNames == null || roleNames.isEmpty())
                ? Set.of(PredefinedRole.USER_ROLE)
                : roleNames;

        Set<Role> roles = new HashSet<>();
        for (String rawName : requested) {
            if (rawName == null || rawName.isBlank()) {
                continue;
            }
            String roleName = rawName.trim().toUpperCase();
            Role role = roleRepository.findById(roleName)
                    .orElseThrow(() -> new AppException(ErrorCode.ROLE_NOT_FOUND));
            roles.add(role);
        }

        if (roles.isEmpty()) {
            roleRepository.findById(PredefinedRole.USER_ROLE).ifPresent(roles::add);
        }
        return roles;
    }

    private String joinRoleNames(Set<Role> roles) {
        if (roles == null || roles.isEmpty()) {
            return "-";
        }
        return roles.stream()
                .filter(role -> role != null && role.getName() != null)
                .map(Role::getName)
                .sorted()
                .collect(Collectors.joining(", "));
    }

    private boolean hasRoleName(Iterable<Role> roles, String roleName) {        if (roles == null) {
            return false;
        }
        for (Role role : roles) {
            if (role != null && roleName.equals(role.getName())) {
                return true;
            }
        }
        return false;
    }

    private void ensureNotSelf(User target) {
        User current = authenticationService.getUserByContext();
        if (current != null && current.getId().equals(target.getId())) {
            throw new AppException(ErrorCode.CANNOT_MODIFY_SELF);
        }
    }

    private void ensureNotLastAdmin(User target) {
        long otherActiveAdmins = userRepository.countActiveUsersByRoleNameExcluding(
                PredefinedRole.ADMIN_ROLE, target.getId());
        if (otherActiveAdmins == 0) {
            throw new AppException(ErrorCode.LAST_ADMIN_PROTECTED);
        }
    }

    private void sendOtp(String email) {
        String otp = String.format("%06d", new Random().nextInt(1_000_000));

        emailVerificationRepository.save(EmailVerification.builder()
                .email(email)
                .otp(otp)
                .expiryTime(LocalDateTime.now().plusMinutes(60))
                .createdAt(LocalDateTime.now())
                .isUsed(false)
                .build());

        emailService.sendOtpEmail(email, otp);
    }

    private AdminUserResponse toResponse(User user) {
        Set<RoleResponse> roles = new LinkedHashSet<>();
        if (user.getRoles() != null) {
            user.getRoles().forEach(role -> roles.add(RoleResponse.builder()
                    .name(role.getName())
                    .description(role.getDescription())
                    .build()));
        }

        ProfileUser profile = user.getProfile();

        return AdminUserResponse.builder()
                .id(user.getId())
                .username(user.getUsername())
                .email(user.getEmail())
                .phone(user.getPhone())
                .dob(user.getDob())
                .full_name(user.getFull_name())
                .roles(roles)
                .avatarUrl(profile != null ? profile.getAvatar_url() : null)
                .bio(profile != null ? profile.getBio() : null)
                .isActive(user.getIsActive())
                .isEmailVerified(user.getIsEmailVerified())
                .provider(user.getProvider())
                .create_at(user.getCreate_at())
                .update_at(user.getUpdate_at())
                .build();
    }
}