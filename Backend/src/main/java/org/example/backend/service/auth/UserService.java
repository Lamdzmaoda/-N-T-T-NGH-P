package org.example.backend.service.auth;

import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import lombok.extern.slf4j.Slf4j;
import org.example.backend.client.GoogleIdentityClient;
import org.example.backend.constrant.PredefinedRole;
import org.example.backend.dto.request.auth.ChangeCurrencyRequest;
import org.example.backend.dto.request.auth.ChangePasswordRequest;
import org.example.backend.dto.request.auth.ChangeUsernameRequest;
import org.example.backend.dto.request.auth.UserRequest;
import org.example.backend.dto.request.auth.UserUpdateRequest;
import org.example.backend.dto.request.auth.VerifyOtpRequest;
import org.example.backend.dto.response.auth.AuthenticationResponse;
import org.example.backend.dto.response.auth.UserResponse;
import org.example.backend.entity.RBAC.Role;
import org.example.backend.entity.User.EmailVerification;
import org.example.backend.entity.User.ProfileUser;
import org.example.backend.entity.User.User;
import org.example.backend.exception.AppException;
import org.example.backend.exception.ErrorCode;
import org.example.backend.mapper.auth.UserMapper;
import org.example.backend.repository.auth.EmailVerificationRepository;
import org.example.backend.repository.auth.RoleRepository;
import org.example.backend.repository.auth.UserRepository;
import org.example.backend.service.email.EmailService;
import org.example.backend.service.upload.CloudinaryService;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.security.access.prepost.PostAuthorize;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;


import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.temporal.ChronoUnit;
import java.util.*;

@Service // Đánh dấu là tầng Service, nơi xử lý logic nghiệp vụ
@RequiredArgsConstructor // Tự động Inject các Repository, Mapper, Encoder qua Constructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
@Slf4j
public class UserService {
    UserRepository userRepository;
    UserMapper userMapper;
    RoleRepository roleRepository;
    PasswordEncoder passwordEncoder;
    EmailService emailService;
    EmailVerificationRepository emailVerificationRepository;
    OtpService otpService;
    CloudinaryService cloudinaryService;

    private final AuthenticationService authenticationService;


    @Transactional
    public UserResponse createUser(UserRequest userRequest) {
        if(userRepository.existsByUsername(userRequest.getUsername())){
            throw new AppException(ErrorCode.USER_EXISTED);
        }
        if (userRepository.existsByEmail(userRequest.getEmail())) {
            throw new AppException(ErrorCode.EMAIL_EXISTED);
        }
        User user = userMapper.toUser(userRequest);
        user.setPassword(passwordEncoder.encode(user.getPassword()));

        // ✅ Gán role mặc định USER cho người dùng mới đăng ký
        HashSet<Role> roles = new HashSet<>();
        roleRepository.findById(PredefinedRole.USER_ROLE).ifPresent(roles::add);
        user.setRoles(roles);

        user = userRepository.save(user);

        ProfileUser profileUser = ProfileUser.builder()
                .user(user)
                .bio("")
                .avatar_url("")
                .build();
        user.setProfile(profileUser);

        // ✅ Lưu lại lần nữa để cascade ProfileUser lưu vào database
        user = userRepository.save(user);

        String otp = String.format("%06d", new Random().nextInt(999999));
        EmailVerification verification = EmailVerification.builder()
                .email(user.getEmail())
                .otp(otp)
                .expiryTime(LocalDateTime.now().plusMinutes(60))
                .createdAt(LocalDateTime.now())
                .isUsed(false)
                .build();

        emailVerificationRepository.save(verification);

        emailService.sendOtpEmail(user.getEmail(), otp);

        return userMapper.toUserResponse(user);
    }
    @PreAuthorize("hasRole('ADMIN')")
    @Transactional(readOnly = true)
    public List<UserResponse> getAllUsers() {
        return userRepository.findAll().stream().map(userMapper :: toUserResponse).toList();

    }
    @PostAuthorize("returnObject.username == authentication.name")
    @Transactional(readOnly = true)
    public UserResponse getUser(String userId) {
        User user = userRepository.findById(userId).orElseThrow(() -> new RuntimeException("User not found"));
        return userMapper.toUserResponse(user);
    }

    @Transactional(readOnly = true)
    public UserResponse getMyInfo() {
        var context = SecurityContextHolder.getContext();
        String name = context.getAuthentication().getName();

        User user = userRepository.findByUsername(name).orElseThrow(() -> new AppException(ErrorCode.USER_NOT_EXISTED));

        return userMapper.toUserResponse(user);
    }
    @PreAuthorize("hasRole('ADMIN')")
    @Transactional
    public UserResponse updateUser(UserUpdateRequest request, String userId) {
        User user = userRepository.findById(userId).orElseThrow();

        userMapper.updateUser(request, user);
        ProfileUser profileUser = user.getProfile();
        if(profileUser == null){
            profileUser = ProfileUser.builder().user(user).build();
        }
        if(request.getBio() != null){
            profileUser.setBio(request.getBio());
        }
        user.setProfile(profileUser);
        return userMapper.toUserResponse(userRepository.save(user));
    }
    @PreAuthorize("hasRole('USER') or hasRole('ADMIN')")
    @Transactional
    public UserResponse uploadAvatar(MultipartFile file) {
        User user = authenticationService.getUserByContext();

        String publicId = "avatar_" + user.getId();
        String avatarUrl = cloudinaryService.uploadFile(file, "avatars", publicId);

        ProfileUser profile = user.getProfile();
        if(profile == null){
            profile = ProfileUser.builder().user(user).build();
        }
        profile.setAvatar_url(avatarUrl);
        user.setProfile(profile);

        return userMapper.toUserResponse(userRepository.save(user));
    }

    @PreAuthorize("isAuthenticated()")
    @Transactional
    public void updatePassword(ChangePasswordRequest request){
        var user = authenticationService.getUserByContext();

        if (!passwordEncoder.matches(
                request.getOldPassword(), user.getPassword())) {
            throw new AppException(ErrorCode.OLD_PASSWORD_INCORRECT);
        }

        if (passwordEncoder.matches(
                request.getNewPassword(), user.getPassword())) {
            throw new AppException(ErrorCode.PASSWORD_SAME_AS_OLD);
        }

        if (!request.getNewPassword().equals(request.getConfirmPassword())) {
            throw new AppException(ErrorCode.PASSWORD_NOT_MATCH);
        }

        user.setPassword(passwordEncoder.encode(request.getNewPassword()));
        userRepository.save(user);
    }

    @Transactional
    public AuthenticationResponse updateUsername(ChangeUsernameRequest request) {
        var user = authenticationService.getUserByContext();
        String nextUsername = request.getUsername().trim();
        if (!nextUsername.equals(user.getUsername()) && userRepository.existsByUsername(nextUsername)) {
            throw new AppException(ErrorCode.USER_EXISTED);
        }
        user.setUsername(nextUsername);
        user = userRepository.save(user);
        return authenticationService.issueTokensForUser(user);
    }

    @Transactional
    public UserResponse updateCurrency(ChangeCurrencyRequest request) {
        var user = authenticationService.getUserByContext();
        user.setCurrency(request.getCurrency().trim().toUpperCase());
        return userMapper.toUserResponse(userRepository.save(user));
    }

    public void sendChangeEmailOtp(String newEmail) {
        String normalized = newEmail.trim().toLowerCase();
        if (userRepository.existsByEmail(normalized)) {
            throw new AppException(ErrorCode.EMAIL_EXISTED);
        }
        otpService.createAndSendOtp(normalized);
    }

    @Transactional
    public UserResponse verifyChangeEmail(VerifyOtpRequest request) {
        String normalized = request.getEmail().trim().toLowerCase();
        if (userRepository.existsByEmail(normalized)) {
            throw new AppException(ErrorCode.EMAIL_EXISTED);
        }
        authenticationService.verifyOtpCode(normalized, request.getOtp().trim());
        var user = authenticationService.getUserByContext();
        user.setEmail(normalized);
        user.setIsEmailVerified(true);
        return userMapper.toUserResponse(userRepository.save(user));
    }



    @Transactional
    public void deleteMyAccount(String confirm) {
        User user = authenticationService.getUserByContext();
        String expected = user.getUsername() != null ? user.getUsername().trim() : "";
        String provided = confirm != null ? confirm.trim() : "";
        if (!expected.isEmpty() && !expected.equals(provided)) {
            throw new AppException(ErrorCode.INVALID_KEY);
        }

        String shortId = user.getId().replace("-", "");
        user.setUsername("deleted_" + shortId);
        user.setEmail("deleted_" + shortId + "@deleted.moniq.local");
        user.setFull_name("Tài khoản đã xóa");
        user.setPhone(null);
        user.setDob(null);
        user.setPassword(passwordEncoder.encode(UUID.randomUUID().toString()));
        user.setIsActive(false);
        user.setIsEmailVerified(false);
        if (user.getProfile() != null) {
            user.getProfile().setAvatar_url(null);
            user.getProfile().setBio(null);
        }
        userRepository.save(user);
        log.info("User {} permanently anonymized and deactivated their account", user.getId());
    }

    @PreAuthorize("hasRole('ADMIN')")
    public void deleteUser(String userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new AppException(ErrorCode.USER_NOT_EXISTED));
        user.setIsActive(false);
        userRepository.save(user);
    }

    @PreAuthorize("hasRole('ADMIN')")
    @Transactional
    public UserResponse toggleUserStatus(String userId){
        User user = userRepository.findById(userId).orElseThrow(() -> new AppException(ErrorCode.USER_NOT_EXISTED));

        boolean currentStatus = user.getIsActive() != null ? user.getIsActive() : true;

        user.setIsActive(!currentStatus);

        return userMapper.toUserResponse(userRepository.save(user));
    }
    @PreAuthorize("hasRole('ADMIN')")
    @Transactional(readOnly = true)
    public Page<UserResponse> getUsersWithFilters(
            String keyword,
            String role,
            LocalDate startDate,
            LocalDate endDate,
            Pageable pageable
    ){
        LocalDateTime start = startDate != null ? startDate.atStartOfDay() : null;
        LocalDateTime end = endDate != null ? endDate.atTime(LocalTime.MAX) : null;

        Page<User> userPage = userRepository.findUsersWithFilters(keyword, role, start, end, pageable);

        return userPage.map(userMapper::toUserResponse);
    }
}
