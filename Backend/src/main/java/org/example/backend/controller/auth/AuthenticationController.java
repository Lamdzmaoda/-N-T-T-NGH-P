package org.example.backend.controller.auth;

import com.nimbusds.jose.JOSEException;
import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import lombok.extern.slf4j.Slf4j;
import org.example.backend.dto.ApiResponse;
import org.example.backend.dto.request.auth.*;
import org.example.backend.dto.response.auth.AuthenticationResponse;
import org.example.backend.dto.response.auth.IntrospectResponse;
import org.example.backend.exception.AppException;
import org.example.backend.service.auth.AuthenticationService;
import org.springframework.web.bind.annotation.*;
import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

import java.text.ParseException;

@Slf4j // Hỗ trợ ghi log ra console
@RestController // Đánh dấu là REST API Controller trả về JSON
@RequestMapping("/auth") // Đường dẫn gốc là /users
@RequiredArgsConstructor // Tự động tạo Constructor để Spring tiêm (Inject) các Service vào
@FieldDefaults(
        level = AccessLevel.PRIVATE,
        makeFinal = true) // Tự động biến các biến khai báo thành 'private final'
public class AuthenticationController {
    AuthenticationService authenticationService;

    @lombok.experimental.NonFinal
    @org.springframework.beans.factory.annotation.Value("${MONIQ_EXPO_CALLBACK:}")
    String expoCallback;


    @PostMapping("/token")
    ApiResponse<AuthenticationResponse> login(
            @RequestBody AuthenticationRequest authenticationRequest,
            HttpServletResponse response) throws AppException, ParseException, JOSEException {
        var result = authenticationService.authenticate(authenticationRequest);
        
        Cookie refreshCookie = new Cookie("refreshToken", result.getRefreshToken());
        refreshCookie.setHttpOnly(true);
        refreshCookie.setSecure(false);
        refreshCookie.setPath("/");
        refreshCookie.setMaxAge(7 * 24 * 3600); // 7 days
        response.addCookie(refreshCookie);

        return ApiResponse.<AuthenticationResponse>builder()
                .result(result)
                .build();
    }
    @PostMapping("/introspect")
    ApiResponse<IntrospectResponse> introspect(@RequestBody IntrospectRequest request) throws ParseException, JOSEException {
        var result = authenticationService.introspect(request);
        return ApiResponse.<IntrospectResponse>builder()
                .result(result)
                .build();
    }
    @PostMapping("/logout")
    ApiResponse<Void> logout(
            @RequestBody LogoutRequest request,
            HttpServletRequest servletRequest,
            HttpServletResponse response) throws ParseException, JOSEException {
        
        String token = request.getToken();
        if (token == null || token.isEmpty()) {
            if (servletRequest.getCookies() != null) {
                for (var c : servletRequest.getCookies()) {
                    if ("refreshToken".equals(c.getName())) {
                        token = c.getValue();
                        break;
                    }
                }
            }
        }
        
        if (token != null && !token.isEmpty()) {
            authenticationService.logout(LogoutRequest.builder().token(token).build());
        }
        
        Cookie cookie = new Cookie("refreshToken", null);
        cookie.setHttpOnly(true);
        cookie.setSecure(false);
        cookie.setPath("/");
        cookie.setMaxAge(0);
        response.addCookie(cookie);

        return ApiResponse.<Void>builder()
                .build();
    }
    @PostMapping("/refresh")
    ApiResponse<AuthenticationResponse> refresh(
            @CookieValue(name = "refreshToken", required = false) String refreshTokenFromCookie,
            @RequestBody(required = false) RefreshRequest request,
            HttpServletResponse response) throws ParseException, JOSEException {
        // 1. Ưu tiên lấy trực tiếp từ HttpOnly Cookie (dành cho Web Frontend)
        String token = refreshTokenFromCookie;
        // 2. Nếu không có Cookie thì mới lấy từ Body (dành cho Mobile App / Postman)
        if ((token == null || token.isEmpty()) && request != null) {
            token = request.getToken();
        }
        // 3. Thực hiện xoay vòng token (Rotation)
        var result = authenticationService.refreshToken(RefreshRequest.builder().token(token).build());

        // 4. Cập nhật lại Cookie mới cho trình duyệt
        Cookie refreshCookie = new Cookie("refreshToken", result.getRefreshToken());
        refreshCookie.setHttpOnly(true);
        refreshCookie.setSecure(false); // Đổi thành true khi deploy HTTPS
        refreshCookie.setPath("/");
        refreshCookie.setMaxAge(7 * 24 * 3600); // 7 ngày
        response.addCookie(refreshCookie);

        return ApiResponse.<AuthenticationResponse>builder()
                .result(result)
                .build();
    }
    @GetMapping(value = "/outbound/google/mobile-callback", produces = "text/html;charset=UTF-8")
    public void outboundGoogleMobileCallback(
            @RequestParam(value = "code", required = false) String code,
            @RequestParam(value = "error", required = false) String error,
            @RequestParam(value = "error_description", required = false) String errorDescription,
            @RequestParam(value = "state", required = false) String state,
            HttpServletResponse response) throws java.io.IOException {
        String appUrl = (state != null && !state.isBlank()) ? state.trim() : "mobile://oauth2/callback";
        boolean allowed = "mobile://oauth2/callback".equals(appUrl)
                || (appUrl.equals(expoCallback) && (appUrl.startsWith("exp://") || appUrl.startsWith("exps://")));
        if (!allowed) {
            response.sendError(HttpServletResponse.SC_BAD_REQUEST, "Invalid mobile callback");
            return;
        }

        StringBuilder target = new StringBuilder(appUrl);
        char sep = appUrl.contains("?") ? '&' : '?';
        if (error != null && !error.isBlank()) {
            target.append(sep).append("error=").append(java.net.URLEncoder.encode(error, java.nio.charset.StandardCharsets.UTF_8));
            if (errorDescription != null && !errorDescription.isBlank()) {
                target.append("&error_description=").append(java.net.URLEncoder.encode(errorDescription, java.nio.charset.StandardCharsets.UTF_8));
            }
        } else if (code != null && !code.isBlank()) {
            target.append(sep).append("code=").append(java.net.URLEncoder.encode(code, java.nio.charset.StandardCharsets.UTF_8));
        } else {
            target.append(sep).append("error=missing_code");
        }

        response.sendRedirect(target.toString());
    }

    @PostMapping("/outbound/google")
    ApiResponse<AuthenticationResponse> outboundGoogleLogin(
            @RequestParam("code") String code,
            @RequestParam(value = "redirectUri", required = false) String redirectUri,
            HttpServletResponse response) {
        var result = authenticationService.outboundAuthenticate(code, redirectUri);
        Cookie refreshCookie = new Cookie("refreshToken", result.getRefreshToken());
        refreshCookie.setHttpOnly(true);
        refreshCookie.setSecure(false);
        refreshCookie.setPath("/");
        refreshCookie.setMaxAge(7 * 24 * 3600); // 7 ngày
        response.addCookie(refreshCookie);
        return ApiResponse.<AuthenticationResponse>builder()
                .result(result)
                .build();
    }

    @PostMapping("/outbound/facebook")
    ApiResponse<AuthenticationResponse> outboundFacebookLogin(
            @RequestParam(value = "accessToken", required = false) String accessToken,
            @RequestParam(value = "code", required = false) String code,
            @RequestParam(value = "redirectUri", required = false) String redirectUri,
            HttpServletResponse response) {
        var result = authenticationService.outboundFacebookAuthenticate(accessToken, code, redirectUri);
        Cookie refreshCookie = new Cookie("refreshToken", result.getRefreshToken());
        refreshCookie.setHttpOnly(true);
        refreshCookie.setSecure(false);
        refreshCookie.setPath("/");
        refreshCookie.setMaxAge(7 * 24 * 3600); // 7 ngày
        response.addCookie(refreshCookie);
        return ApiResponse.<AuthenticationResponse>builder()
                .result(result)
                .build();
    }
    @PostMapping("/verify-otp")
    public ApiResponse<AuthenticationResponse> verifyOtp(
            @RequestBody @jakarta.validation.Valid org.example.backend.dto.request.auth.VerifyOtpRequest request,
            HttpServletResponse response) {
        var result = authenticationService.verifyEmailOtp(request);

        Cookie refreshCookie = new Cookie("refreshToken", result.getRefreshToken());
        refreshCookie.setHttpOnly(true);
        refreshCookie.setSecure(false);
        refreshCookie.setPath("/");
        refreshCookie.setMaxAge(7 * 24 * 3600);
        response.addCookie(refreshCookie);

        return ApiResponse.<AuthenticationResponse>builder()
                .result(result)
                .build();
    }

    @PostMapping("/resend-otp")
    public ApiResponse<String> resendOtp(
            @RequestBody @jakarta.validation.Valid org.example.backend.dto.request.auth.ResendOtpRequest request) {
        authenticationService.resendOtp(request.getEmail());
        return ApiResponse.<String>builder()
                .result("Mã OTP mới đã được gửi tới email của bạn")
                .build();
    }
    @PostMapping("/forgot-password")
    public ApiResponse<String> forgotPassword(
            @RequestBody @jakarta.validation.Valid ForgotPasswordRequest request) {
        authenticationService.forgotPassword(request.getEmail());
        return ApiResponse.<String>builder()
                .result("Mã OTP đã được gửi tới email của bạn")
                .build();
    }

    @PostMapping("/reset-password")
    public ApiResponse<String> resetPassword(
            @RequestBody @jakarta.validation.Valid ResetPasswordRequest request) {
        authenticationService.resetPassword(request);
        return ApiResponse.<String>builder()
                .result("Đặt lại mật khẩu thành công")
                .build();
    }
    @PostMapping("/verify-reset-otp")
    public ApiResponse<String> verifyResetOtp(
            @RequestBody @jakarta.validation.Valid VerifyResetOtpRequest request) {
        authenticationService.verifyResetOtp(request);
        return ApiResponse.<String>builder()
                .result("Mã OTP hợp lệ")
                .build();
    }
}
