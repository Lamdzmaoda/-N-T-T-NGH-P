package org.example.backend.service.contact;

import jakarta.servlet.http.HttpServletRequest;
import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import lombok.extern.slf4j.Slf4j;
import org.example.backend.constrant.AuditAction;
import org.example.backend.dto.request.contact.AdminContactUpdateRequest;
import org.example.backend.dto.request.contact.ContactSubmitRequest;
import org.example.backend.dto.response.contact.ContactMessageResponse;
import org.example.backend.entity.contact.ContactMessage;
import org.example.backend.enums.ContactStatus;
import org.example.backend.exception.AppException;
import org.example.backend.exception.ErrorCode;
import org.example.backend.repository.contact.ContactMessageRepository;
import org.example.backend.service.admin.AuditLogService;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletRequestAttributes;

import java.time.Instant;
import java.util.ArrayDeque;
import java.util.Deque;
import java.util.Locale;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

@Slf4j
@Service
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class ContactService {

    private static final int MAX_REQUESTS_PER_WINDOW = 3;
    private static final long WINDOW_MILLIS = 10 * 60 * 1000L; // 10 phút

    ContactMessageRepository contactMessageRepository;
    AuditLogService auditLogService;

    // Rate limit in-memory theo IP (đủ cho single-instance đồ án).
    Map<String, Deque<Long>> rateLimitBuckets = new ConcurrentHashMap<>();

    /* ==================== PUBLIC ==================== */

    @Transactional
    public void submit(ContactSubmitRequest request) {
        // Honeypot: bot điền field ẩn -> giả vờ thành công, không lưu.
        if (request.getWebsite() != null && !request.getWebsite().isBlank()) {
            log.info("Contact honeypot triggered, dropping submission");
            return;
        }

        HttpServletRequest httpRequest = currentRequest();
        String ip = resolveClientIp(httpRequest);
        enforceRateLimit(ip);

        ContactMessage message = ContactMessage.builder()
                .name(request.getName().trim())
                .email(request.getEmail().trim())
                .subject(trimToNull(request.getSubject()))
                .rating(request.getRating())
                .message(request.getMessage().trim())
                .status(ContactStatus.NEW)
                .ipAddress(ip)
                .userAgent(httpRequest != null ? truncate(httpRequest.getHeader("User-Agent"), 512) : null)
                .isDeleted(false)
                .build();

        contactMessageRepository.save(message);
    }

    /* ==================== ADMIN ==================== */

    @Transactional(readOnly = true)
    public Page<ContactMessageResponse> search(String keyword, String status, Pageable pageable) {
        ContactStatus statusEnum = parseStatusOrNull(status);
        return contactMessageRepository.search(keyword, statusEnum, pageable).map(this::toResponse);
    }

    @Transactional(readOnly = true)
    public ContactMessageResponse getById(String id) {
        return toResponse(findActiveById(id));
    }

    @Transactional
    public ContactMessageResponse update(String id, AdminContactUpdateRequest request) {
        ContactMessage message = findActiveById(id);

        if (request.getStatus() != null && !request.getStatus().isBlank()) {
            message.setStatus(parseStatusRequired(request.getStatus()));
        }
        if (request.getAdminNote() != null) {
            message.setAdminNote(trimToNull(request.getAdminNote()));
        }
        message.setHandledBy(currentUsername());

        ContactMessage saved = contactMessageRepository.save(message);

        auditLogService.record(
                AuditAction.CONTACT_UPDATE,
                "CONTACT",
                saved.getId(),
                saved.getEmail(),
                "Cập nhật liên hệ " + saved.getEmail() + " -> " + saved.getStatus());

        return toResponse(saved);
    }

    @Transactional
    public void delete(String id) {
        ContactMessage message = findActiveById(id);
        message.setIsDeleted(true);
        contactMessageRepository.save(message);

        auditLogService.record(
                AuditAction.CONTACT_DELETE,
                "CONTACT",
                message.getId(),
                message.getEmail(),
                "Xóa liên hệ từ " + message.getEmail());
    }

    /* ==================== HELPERS ==================== */

    private void enforceRateLimit(String ip) {
        String key = (ip == null || ip.isBlank()) ? "unknown" : ip;
        long now = Instant.now().toEpochMilli();
        Deque<Long> deque = rateLimitBuckets.computeIfAbsent(key, k -> new ArrayDeque<>());
        synchronized (deque) {
            while (!deque.isEmpty() && now - deque.peekFirst() > WINDOW_MILLIS) {
                deque.pollFirst();
            }
            if (deque.size() >= MAX_REQUESTS_PER_WINDOW) {
                throw new AppException(ErrorCode.CONTACT_RATE_LIMITED);
            }
            deque.addLast(now);
        }
    }

    private ContactMessage findActiveById(String id) {
        return contactMessageRepository.findByIdAndIsDeletedFalse(id)
                .orElseThrow(() -> new AppException(ErrorCode.CONTACT_NOT_FOUND));
    }

    private ContactStatus parseStatusOrNull(String status) {
        if (status == null || status.isBlank()) return null;
        return parseStatusRequired(status);
    }

    private ContactStatus parseStatusRequired(String status) {
        try {
            return ContactStatus.valueOf(status.trim().toUpperCase(Locale.ROOT));
        } catch (Exception ex) {
            throw new AppException(ErrorCode.CONTACT_INVALID_STATUS);
        }
    }

    private String currentUsername() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication == null || !authentication.isAuthenticated()
                || "anonymousUser".equals(authentication.getName())) {
            return null;
        }
        return authentication.getName();
    }

    private HttpServletRequest currentRequest() {
        if (RequestContextHolder.getRequestAttributes() instanceof ServletRequestAttributes attributes) {
            return attributes.getRequest();
        }
        return null;
    }

    private String resolveClientIp(HttpServletRequest request) {
        if (request == null) return "unknown";
        String forwarded = request.getHeader("X-Forwarded-For");
        if (forwarded != null && !forwarded.isBlank()) {
            return truncate(forwarded.split(",")[0].trim(), 64);
        }
        return truncate(request.getRemoteAddr(), 64);
    }

    private String trimToNull(String value) {
        if (value == null) return null;
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }

    private String truncate(String value, int maxLength) {
        if (value == null) return null;
        return value.length() <= maxLength ? value : value.substring(0, maxLength);
    }

    private ContactMessageResponse toResponse(ContactMessage message) {
        return ContactMessageResponse.builder()
                .id(message.getId())
                .name(message.getName())
                .email(message.getEmail())
                .subject(message.getSubject())
                .rating(message.getRating())
                .message(message.getMessage())
                .status(message.getStatus())
                .adminNote(message.getAdminNote())
                .handledBy(message.getHandledBy())
                .ipAddress(message.getIpAddress())
                .userAgent(message.getUserAgent())
                .create_at(message.getCreate_at())
                .update_at(message.getUpdate_at())
                .build();
    }
}
