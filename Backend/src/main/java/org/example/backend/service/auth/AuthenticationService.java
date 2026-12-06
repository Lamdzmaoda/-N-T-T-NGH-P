package org.example.backend.service.auth;

import com.nimbusds.jose.*;
import com.nimbusds.jose.crypto.MACSigner;
import com.nimbusds.jose.crypto.MACVerifier;
import com.nimbusds.jwt.JWTClaimsSet;
import com.nimbusds.jwt.SignedJWT;
import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;

import lombok.experimental.FieldDefaults;
import lombok.experimental.NonFinal;
import lombok.extern.slf4j.Slf4j;
import org.example.backend.client.GoogleIdentityClient;
import org.example.backend.constrant.PredefinedRole;
import org.example.backend.dto.request.auth.*;
import org.example.backend.dto.response.auth.AuthenticationResponse;
import org.example.backend.dto.response.auth.IntrospectResponse;
import org.example.backend.entity.RBAC.Role;
import org.example.backend.entity.User.EmailVerification;
import org.example.backend.entity.User.InvalidatedToken;
import org.example.backend.entity.User.ProfileUser;
import org.example.backend.entity.User.User;

import org.example.backend.exception.AppException;
import org.example.backend.exception.ErrorCode;
import org.example.backend.repository.auth.EmailVerificationRepository;
import org.example.backend.repository.auth.InvalidatedTokenRepository;
import org.example.backend.repository.auth.RoleRepository;
import org.example.backend.repository.auth.UserRepository;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.CollectionUtils;

import java.text.ParseException;
import java.time.Instant;
import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;
import java.util.*;

@Service // Đánh dấu là tầng Service, nơi xử lý logic nghiệp vụ
@RequiredArgsConstructor // Tự động Inject các Repository, Mapper, Encoder qua Constructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
@Slf4j
public class AuthenticationService {
    UserRepository userRepository;
    InvalidatedTokenRepository invalidatedTokenRepository;

    @NonFinal
    @Value("${jwt.signerKey}")
    protected String SIGNER_KEY;
    @NonFinal
    @Value("${jwt.access-token-expiration}")
    protected long VALID_DURATION;
    @NonFinal
    @Value("${jwt.refresh-token-expiration}")
    protected long REFRESHABLE_DURATION;
    GoogleIdentityClient googleIdentityClient;
    RoleRepository roleRepository;
    EmailVerificationRepository emailVerificationRepository;
    OtpService otpService;
    @Transactional
    public AuthenticationResponse authenticate(AuthenticationRequest authenticationRequest) {
        String identifier = authenticationRequest.getUsername();
        var user = userRepository.findByUsername(identifier).or(() -> userRepository.findByEmail(identifier))
                .orElseThrow(() -> new AppException(ErrorCode.USER_NOT_EXISTED));
        PasswordEncoder passwordEncoder = new BCryptPasswordEncoder(10);

        boolean authenticated = passwordEncoder.matches(authenticationRequest.getPassword(), user.getPassword());
        if (!authenticated) {
            throw new AppException(ErrorCode.UNAUTHENTICATED);
        }
        if (Boolean.FALSE.equals(user.getIsActive())) {
            throw new AppException(ErrorCode.USER_LOCKED);
        }
        if (Boolean.FALSE.equals(user.getIsEmailVerified())) {
            try{
                resendOtp(user.getEmail());
            }catch (Exception e){
                log.error("Lỗi khi tự động gửi OTP lúc đăng nhập: {}", e.getMessage());
            }
            throw new AppException(ErrorCode.EMAIL_NOT_VERIFIED, user.getEmail());
        }
        Date expiryTime = new Date(Instant.now().plus(REFRESHABLE_DURATION, ChronoUnit.SECONDS).toEpochMilli());
        var token = generateAccessToken(user);
        var refreshToken = generateRefreshToken(user, expiryTime);

        return AuthenticationResponse.builder()
                .accessToken(token)
                .refreshToken(refreshToken)
                .authenticated(true)
                .build();
    }

    public IntrospectResponse introspect(IntrospectRequest introspectRequest) throws JOSEException, ParseException {
        var token = introspectRequest.getToken();
        boolean isValid = true;
        try {
            verifyToken(token, false);
        } catch (AppException e) {
            isValid = false;
        }
        return IntrospectResponse.builder()
                .valid(isValid)
                .build();
    }

    public void logout(LogoutRequest request) throws ParseException, JOSEException {
        try {
            // Parse token để lấy chữ ký và jti
            SignedJWT signedJWT = SignedJWT.parse(request.getToken());
            JWSVerifier verifier = new MACVerifier(SIGNER_KEY.getBytes());
            // 1. Kiểm tra chữ ký hợp lệ
            if (!signedJWT.verify(verifier)) {
                return;
            }

            String jit = signedJWT.getJWTClaimsSet().getJWTID();
            Date expiryTime = signedJWT.getJWTClaimsSet().getExpirationTime();

            // 2. Nếu token chưa hết hạn thì đưa vào bảng invalidated_tokens để hủy
            if (expiryTime != null && expiryTime.after(new Date())) {
                InvalidatedToken invalidatedToken = InvalidatedToken.builder()
                        .id(jit)
                        .expiryTime(expiryTime)
                        .build();
                invalidatedTokenRepository.save(invalidatedToken);
            }
        } catch (AppException e) {
            log.error("Logout failed");
        }
    }

    public User getUserByContext() {
        String username = Objects.requireNonNull(SecurityContextHolder.getContext().getAuthentication()).getName();
        return userRepository.findByUsername(username).orElseThrow(() -> new AppException(ErrorCode.USER_NOT_EXISTED));
    }
    @Transactional
    public AuthenticationResponse outboundAuthenticate(String code){
        var googleUser = googleIdentityClient.fetchUserInfo(code);

        User user = userRepository.findByEmail(googleUser.getEmail()).orElseGet(() -> {
            HashSet<Role> roles = new HashSet<>();
            roleRepository.findById(PredefinedRole.USER_ROLE).ifPresent(roles::add);

            User newUser = User.builder()
                    .email(googleUser.getEmail())
                    .username(googleUser.getEmail())
                    .full_name(googleUser.getName())
                    .provider("GOOGLE")
                    .isActive(true)
                    .roles(roles)
                    .build();
            newUser = userRepository.save(newUser);

            ProfileUser profile = ProfileUser.builder()
                    .user(newUser)
                    .avatar_url(googleUser.getPicture() != null ? googleUser.getPicture() : "")
                    .bio("")
                    .build();
            newUser.setProfile(profile);
            return userRepository.save(newUser);
        });

        if(Boolean.FALSE.equals(user.getIsActive())){
            throw new AppException(ErrorCode.USER_LOCKED);
        }

        Date expiryTime = new Date(Instant.now().plus(REFRESHABLE_DURATION, ChronoUnit.SECONDS).toEpochMilli());
        var token = generateAccessToken(user);
        var refreshToken = generateRefreshToken(user, expiryTime);

        return AuthenticationResponse.builder()
                .accessToken(token)
                .refreshToken(refreshToken)
                .authenticated(true)
                .build();
    }

    public AuthenticationResponse refreshToken(RefreshRequest request) throws ParseException, JOSEException {
        if (request.getToken() == null || request.getToken().isEmpty()) {
            throw new AppException(ErrorCode.UNAUTHENTICATED);
        }
        var signJWT = verifyToken(request.getToken(), true);

        var jit = signJWT.getJWTClaimsSet().getJWTID();
        var expiryTime = signJWT.getJWTClaimsSet().getExpirationTime();

        InvalidatedToken invalidatedToken = InvalidatedToken.builder()
                .id(jit)
                .expiryTime(expiryTime)
                .build();

        invalidatedTokenRepository.save(invalidatedToken);

        var username = signJWT.getJWTClaimsSet().getSubject();

        var user = userRepository.findByUsername(username)
                .orElseThrow(() -> new AppException(ErrorCode.UNAUTHENTICATED));

        // Cấp cặp token mới (Refresh Token Rotation)
        var newAccessToken = generateAccessToken(user);
        var newRefreshToken = generateRefreshToken(user, expiryTime);
        return AuthenticationResponse.builder()
                .accessToken(newAccessToken)
                .refreshToken(newRefreshToken)
                .authenticated(true)
                .build();
    }

    public String extractUserIdFromToken(String token) {
        try {
            SignedJWT signedJWT = verifyToken(token, false);
            String username = signedJWT.getJWTClaimsSet().getSubject();
            User user = userRepository.findByUsername(username)
                    .orElseThrow(() -> new AppException(ErrorCode.USER_NOT_EXISTED));
            return user.getId();
        } catch (Exception e) {
            log.error("Không thể giải mã User ID từ JWT: {}", e.getMessage());
            throw new AppException(ErrorCode.UNAUTHENTICATED);
        }
    }

    @Transactional
    public AuthenticationResponse verifyEmailOtp(VerifyOtpRequest request){
        EmailVerification verification = emailVerificationRepository
                .findFirstByEmailAndOtpAndIsUsedFalseAndExpiryTimeAfterOrderByCreatedAtDesc(
                        request.getEmail(), request.getOtp(), LocalDateTime.now()
                )
                .orElseThrow(() -> new AppException(ErrorCode.INVALID_OTP));

        // Dùng xong thì vô hiệu hoá toàn bộ OTP còn treo của email này.
        var pending = emailVerificationRepository.findByEmailAndIsUsedFalse(request.getEmail());
        pending.forEach(v -> v.setUsed(true));
        verification.setUsed(true);
        emailVerificationRepository.saveAll(pending);

        User user = userRepository.findByEmail(request.getEmail()).orElseThrow(() -> new AppException(ErrorCode.USER_NOT_EXISTED));

        user.setIsEmailVerified(true);
        userRepository.save(user);
        log.info("Đã xác thực email: {}", request.getEmail());
        Date expiryTime = new Date(Instant.now().plus(REFRESHABLE_DURATION, ChronoUnit.SECONDS).toEpochMilli());
        var token = generateAccessToken(user);
        var refreshToken = generateRefreshToken(user, expiryTime);

        return AuthenticationResponse.builder()
                .accessToken(token)
                .refreshToken(refreshToken)
                .authenticated(true)
                .build();
    }
    /**
     * Gửi lại OTP. Không cần @Transactional ở đây vì OtpService tự mở
     * transaction REQUIRES_NEW — nhờ vậy OTP vẫn được lưu kể cả khi
     * caller (vd. authenticate) ném AppException và rollback.
     */
    public void resendOtp(String email){
        User user = userRepository.findByEmail(email).orElseThrow(() -> new AppException(ErrorCode.USER_NOT_EXISTED));

        if(Boolean.TRUE.equals(user.getIsEmailVerified())){
            throw new AppException(ErrorCode.EMAIL_ALREADY_VERIFIED);
        }

        otpService.createAndSendOtp(email);
    }

    private String signToken(JWTClaimsSet jwtClaimsSet) {
        JWSHeader header = new JWSHeader(JWSAlgorithm.HS512);
        Payload payload = new Payload(jwtClaimsSet.toJSONObject());
        JWSObject jwsObject = new JWSObject(header, payload);
        try {
            jwsObject.sign(new MACSigner(SIGNER_KEY.getBytes()));
            return jwsObject.serialize();
        } catch (JOSEException e) {
            log.error("Can't create token", e.getMessage());
            throw new RuntimeException(e);
        }
    }

    private String generateAccessToken(User user) {
        JWTClaimsSet jwtClaimsSet = new JWTClaimsSet.Builder()
                .subject(user.getUsername())
                .issuer("lamdzbodoi")
                .issueTime(new Date())
                .expirationTime(new Date(
                        Instant.now().plus(VALID_DURATION, ChronoUnit.SECONDS).toEpochMilli()))
                .jwtID(UUID.randomUUID().toString())
                .claim("token_type", "ACCESS_TOKEN")
                .claim("scope", buildScope(user))
                .build();
        return signToken(jwtClaimsSet);
    }

    private String generateRefreshToken(User user, Date expiryTime) {
        JWTClaimsSet jwtClaimsSet = new JWTClaimsSet.Builder()
                .subject(user.getUsername())
                .issuer("lamdzbodois")
                .issueTime(new Date())
                .expirationTime(expiryTime)
                .jwtID(UUID.randomUUID().toString())
                .claim("token_type", "REFRESH_TOKEN")
                .build();
        return signToken(jwtClaimsSet);
    }

    private String buildScope(User user) {
        StringJoiner stringJoiner = new StringJoiner(" ");
        if (!CollectionUtils.isEmpty(user.getRoles()))
            user.getRoles().forEach(role -> {
                stringJoiner.add("ROLE_" + role.getName());
                if (!CollectionUtils.isEmpty(role.getPermissions())) {
                    role.getPermissions().forEach(permission -> stringJoiner.add(permission.getName()));
                }
            });
        return stringJoiner.toString();
    }

    private SignedJWT verifyToken(String token, boolean isRefresh) throws JOSEException, ParseException {
        JWSVerifier verifier = new MACVerifier(SIGNER_KEY.getBytes());

        SignedJWT signedJWT = SignedJWT.parse(token);
        var verified = signedJWT.verify(verifier);
        Date expiryTime = signedJWT.getJWTClaimsSet().getExpirationTime();
        // 1. Kiểm tra chữ ký và hạn sử dụng
        if (!verified || expiryTime == null || !expiryTime.after(new Date())) {
            throw new AppException(ErrorCode.UNAUTHENTICATED);
        }
        // 2. Kiểm tra xem token đã bị logout / thu hồi chưa
        if (invalidatedTokenRepository.existsById(signedJWT.getJWTClaimsSet().getJWTID())) {
            throw new AppException(ErrorCode.UNAUTHENTICATED);
        }
        // 3. Kiểm tra đúng loại Token:
        // Nếu đang verify để refresh thì token_type BẮT BUỘC phải là REFRESH_TOKEN
        String tokenType = (String) signedJWT.getJWTClaimsSet().getClaim("token_type");
        if (isRefresh && !"REFRESH_TOKEN".equals(tokenType)) {
            throw new AppException(ErrorCode.UNAUTHENTICATED);
        }
        if (!isRefresh && !"ACCESS_TOKEN".equals(tokenType)) {
            throw new AppException(ErrorCode.UNAUTHENTICATED);
        }
        return signedJWT;
    }
}
