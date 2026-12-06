package org.example.backend.configuration;

import jakarta.annotation.PostConstruct;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

/**
 * Cảnh báo sớm nếu SMTP chưa được cấu hình thật.
 * Thiếu cấu hình thì app vẫn chạy nhưng OTP sẽ không gửi được (lỗi chỉ nằm trong log).
 */
@Component
@Slf4j
public class MailConfigValidator {

    @Value("${spring.mail.username:}")
    private String username;

    @Value("${spring.mail.password:}")
    private String password;

    @PostConstruct
    void validate() {
        boolean usernameMissing = username == null
                || username.isBlank()
                || username.contains("your-email");
        boolean passwordMissing = password == null
                || password.isBlank()
                || password.contains("your-app-password");

        if (usernameMissing || passwordMissing) {
            log.warn("""
                    ⚠️  SMTP CHƯA ĐƯỢC CẤU HÌNH THẬT!
                    Đặt SPRING_MAIL_USERNAME và SPRING_MAIL_PASSWORD (Gmail App Password 16 ký tự)
                    rồi khởi động lại backend. Nếu không, email OTP sẽ KHÔNG được gửi.
                    """);
            return;
        }

        log.info("✅ SMTP đã cấu hình cho tài khoản: {}", username);
    }
}
