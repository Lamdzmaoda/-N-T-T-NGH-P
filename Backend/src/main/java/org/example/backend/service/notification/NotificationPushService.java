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
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;

import static org.springframework.transaction.annotation.Propagation.MANDATORY;

@Slf4j
@Service
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class NotificationPushService {

    NotificationService notificationService;
    SimpMessagingTemplate simpMessagingTemplate;

    public void notify(User user, String title, String message, NotificationType type, String actionUrl) {
        notify(user, title, message, type, actionUrl, null);
    }

    /** Lưu thông báo vào MySQL và đẩy realtime tới kênh cá nhân của user qua WebSocket. */
    public void notify(User user, String title, String message, NotificationType type, String actionUrl, String aiPrompt) {
        Notification notification = notificationService.createNotification(user, title, message, type, actionUrl, aiPrompt);
        NotificationResponse payload = payloadOf(notification);
        send(user.getId(), payload);
        log.info("Đã bắn thông báo WebSocket [{}] tới User {}", type, user.getUsername());
    }

    public void notifyOncePerDay(User user, String title, String message, NotificationType type, String actionUrl, String aiPrompt) {
        if (notificationService.existsToday(user.getId(), type, title)) {
            return;
        }
        notify(user, title, message, type, actionUrl, aiPrompt);
    }
    private NotificationResponse payloadOf(Notification notification) {
        LocalDateTime createdAt = notification.getCreatedAt() != null ? notification.getCreatedAt() : LocalDateTime.now();
        return NotificationResponse.builder()
                .id(notification.getId())
                .title(notification.getTitle())
                .message(notification.getMessage())
                .type(notification.getType())
                .isRead(false)
                .actionUrl(notification.getActionUrl())
                .aiPrompt(notification.getAiPrompt())
                .createdAt(createdAt)
                .build();
    }

    private void send(String userId, NotificationResponse payload) {
        simpMessagingTemplate.convertAndSendToUser(userId, "/queue/notifications", payload);
    }


    @Transactional(propagation = MANDATORY)
    public void notifyAfterCommit(User user, String title, String message,
                                  NotificationType type, String actionUrl) {
        notifyAfterCommit(user, title, message, type, actionUrl, null);
    }

    @Transactional(propagation = MANDATORY)
    public void notifyAfterCommit(User user, String title, String message,
                                  NotificationType type, String actionUrl, String aiPrompt) {
        Notification saved = notificationService.createNotification(
                user, title, message, type, actionUrl, aiPrompt);
        String userId = user.getId();
        NotificationResponse payload = payloadOf(saved);
        org.springframework.transaction.support.TransactionSynchronizationManager.registerSynchronization(
                new org.springframework.transaction.support.TransactionSynchronization() {
                    @Override
                    public void afterCommit() {
                        try {
                            send(userId, payload);
                        } catch (RuntimeException ex) {
                            log.warn("Không đẩy được thông báo đã lưu {}", payload.getId(), ex);
                        }
                    }
                });
    }

}