package org.example.backend.service.auth;

import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import lombok.extern.slf4j.Slf4j;
import org.example.backend.entity.User.EmailVerification;
import org.example.backend.repository.auth.EmailVerificationRepository;
import org.example.backend.service.email.EmailService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.List;

/**
 * Tạo và gửi OTP trong một transaction riêng (REQUIRES_NEW).
 *
 * Lý do: luồng đăng nhập khi chưa xác thực sẽ tạo OTP rồi ném AppException
 * để báo EMAIL_NOT_VERIFIED. Nếu OTP được lưu trong transaction của lời gọi,
 * transaction đó rollback theo exception -> OTP trong DB biến mất trong khi
 * email đã gửi đi. REQUIRES_NEW bảo đảm OTP được commit độc lập.
 */
@Service
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
@Slf4j
public class OtpService {

    static final int OTP_VALID_MINUTES = 10;
    static final SecureRandom RANDOM = new SecureRandom();

    EmailVerificationRepository emailVerificationRepository;
    EmailService emailService;

    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public String createAndSendOtp(String email) {
        String otp = String.format("%06d", RANDOM.nextInt(1_000_000));

        // Chỉ mã mới nhất còn hiệu lực.
        List<EmailVerification> oldVerifications = emailVerificationRepository.findByEmailAndIsUsedFalse(email);
        oldVerifications.forEach(v -> v.setUsed(true));
        emailVerificationRepository.saveAll(oldVerifications);

        LocalDateTime now = LocalDateTime.now();
        EmailVerification verification = EmailVerification.builder()
                .email(email)
                .otp(otp)
                .expiryTime(now.plusMinutes(OTP_VALID_MINUTES))
                .createdAt(now)
                .isUsed(false)
                .build();
        emailVerificationRepository.save(verification);

        emailService.sendOtpEmail(email, otp);
        log.info("Da tao OTP cho {} (het han sau {} phut)", email, OTP_VALID_MINUTES);
        return otp;
    }
}
