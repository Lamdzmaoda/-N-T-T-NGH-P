package org.example.backend.service.admin;

import jakarta.servlet.http.HttpServletRequest;
import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import lombok.extern.slf4j.Slf4j;
import org.example.backend.dto.response.admin.AdminAuditLogFilterOptionsResponse;
import org.example.backend.dto.response.admin.AdminAuditLogResponse;
import org.example.backend.entity.User.User;
import org.example.backend.entity.audit.AuditLog;
import org.example.backend.exception.AppException;
import org.example.backend.exception.ErrorCode;
import org.example.backend.repository.audit.AuditLogRepository;
import org.example.backend.repository.auth.UserRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletRequestAttributes;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;

@Slf4j
@Service
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class AuditLogService {

    AuditLogRepository auditLogRepository;
    UserRepository userRepository;

    /**
     * Ghi nhật ký hành động của quản trị viên.
     * Không bao giờ ném lỗi ra ngoài để không làm hỏng nghiệp vụ chính.
     */
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void record(String action,
                       String targetType,
                       String targetId,
                       String targetLabel,
                       String detail) {
        try {
            AuditLog.AuditLogBuilder builder = AuditLog.builder()
                    .action(action)
                    .targetType(targetType)
                    .targetId(targetId)
                    .targetLabel(truncate(targetLabel, 255))
                    .detail(detail);

            Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
            if (authentication != null && authentication.isAuthenticated()
                    && !"anonymousUser".equals(authentication.getName())) {
                String username = authentication.getName();
                builder.actorUsername(username);
                userRepository.findByUsername(username).ifPresent((User actor) -> {
                    builder.actorId(actor.getId());
                    builder.actorEmail(actor.getEmail());
                });
            }

            HttpServletRequest request = currentRequest();
            if (request != null) {
                builder.ipAddress(resolveClientIp(request));
                builder.userAgent(truncate(request.getHeader("User-Agent"), 512));
            }

            auditLogRepository.save(builder.build());
        } catch (Exception ex) {
            log.warn("Không ghi được nhật ký hành động {}: {}", action, ex.getMessage());
        }
    }

    @Transactional(readOnly = true)
    public Page<AdminAuditLogResponse> search(String keyword,
                                              String action,
                                              String targetType,
                                              LocalDate startDate,
                                              LocalDate endDate,
                                              Pageable pageable) {
        LocalDateTime start = startDate != null ? startDate.atStartOfDay() : null;
        LocalDateTime end = endDate != null ? endDate.atTime(LocalTime.MAX) : null;

        return auditLogRepository.search(keyword, action, targetType, start, end, pageable)
                .map(this::toResponse);
    }

    @Transactional(readOnly = true)
    public AdminAuditLogResponse get(String auditLogId) {
        return auditLogRepository.findById(auditLogId)
                .map(this::toResponse)
                .orElseThrow(() -> new AppException(ErrorCode.AUDIT_LOG_NOT_FOUND));
    }

    @Transactional(readOnly = true)
    public AdminAuditLogFilterOptionsResponse getFilterOptions() {
        return AdminAuditLogFilterOptionsResponse.builder()
                .actions(auditLogRepository.findDistinctActions())
                .targetTypes(auditLogRepository.findDistinctTargetTypes())
                .build();
    }

    private AdminAuditLogResponse toResponse(AuditLog auditLog) {
        return AdminAuditLogResponse.builder()
                .id(auditLog.getId())
                .actorId(auditLog.getActorId())
                .actorUsername(auditLog.getActorUsername())
                .actorEmail(auditLog.getActorEmail())
                .action(auditLog.getAction())
                .targetType(auditLog.getTargetType())
                .targetId(auditLog.getTargetId())
                .targetLabel(auditLog.getTargetLabel())
                .detail(auditLog.getDetail())
                .ipAddress(auditLog.getIpAddress())
                .userAgent(auditLog.getUserAgent())
                .create_at(auditLog.getCreate_at())
                .build();
    }

    private HttpServletRequest currentRequest() {
        if (RequestContextHolder.getRequestAttributes() instanceof ServletRequestAttributes attributes) {
            return attributes.getRequest();
        }
        return null;
    }

    private String resolveClientIp(HttpServletRequest request) {
        String forwarded = request.getHeader("X-Forwarded-For");
        if (forwarded != null && !forwarded.isBlank()) {
            return truncate(forwarded.split(",")[0].trim(), 64);
        }
        return truncate(request.getRemoteAddr(), 64);
    }

    private String truncate(String value, int maxLength) {
        if (value == null) {
            return null;
        }
        return value.length() <= maxLength ? value : value.substring(0, maxLength);
    }
}
