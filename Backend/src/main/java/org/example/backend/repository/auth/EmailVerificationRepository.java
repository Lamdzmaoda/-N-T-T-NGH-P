package org.example.backend.repository.auth;

import org.example.backend.entity.User.EmailVerification;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Repository
public interface EmailVerificationRepository extends JpaRepository<EmailVerification, String> {
    Optional<EmailVerification> findTopByEmailAndIsUsedFalseOrderByExpiryTimeDesc(String email);

    List<EmailVerification> findByEmailAndIsUsedFalse(String email);

    /**
     * Dùng findFirst...OrderBy để tránh IncorrectResultSizeDataAccessException
     * nếu dữ liệu cũ có nhiều bản ghi trùng cùng một mã OTP.
     */
    Optional<EmailVerification> findFirstByEmailAndOtpAndIsUsedFalseAndExpiryTimeAfterOrderByCreatedAtDesc(
            String email, String otp, LocalDateTime now);
}
