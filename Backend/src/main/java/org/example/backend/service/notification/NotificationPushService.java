package org.example.backend.service.notification;

import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import lombok.extern.slf4j.Slf4j;
import org.example.backend.dto.response.notification.NotificationResponse;
import org.example.backend.entity.Notification;
import org.example.backend.entity.User.User;
import org.example.backend.enums.NotificationType;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;

@Slf4j
@Service
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class NotificationPushService {

    NotificationService notificationService;
    SimpMessagingTemplate simpMessagingTemplate;

    /** Lưu thông báo vào MySQL và đẩy realtime tới kênh cá nhân của user qua WebSocket. */
    public void notify(User user, String title, String message, NotificationType type, String actionUrl) {
        Notification notification = notificationService.createNotification(user, title, message, type, actionUrl);
        LocalDateTime createdAt = notification.getCreatedAt() != null ? notification.getCreatedAt() : LocalDateTime.now();

        NotificationResponse payload = NotificationResponse.builder()
                .id(notification.getId())
                .title(notification.getTitle())
                .message(notification.getMessage())
                .type(notification.getType())
                .isRead(false)
                .actionUrl(notification.getActionUrl())
                .createdAt(createdAt)
                .build();

        simpMessagingTemplate.convertAndSendToUser(user.getId(), "/queue/notifications", payload);
        log.info("Đã bắn thông báo WebSocket [{}] tới User {}", type, user.getUsername());
    }
}