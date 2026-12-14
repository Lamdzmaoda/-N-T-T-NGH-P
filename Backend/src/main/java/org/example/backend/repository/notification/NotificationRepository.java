package org.example.backend.repository.notification;

import org.example.backend.entity.Notification;
import org.example.backend.enums.NotificationType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Repository
public interface NotificationRepository extends JpaRepository<Notification, String> {
    List<Notification> findByUserIdOrderByCreatedAtDesc(String userId);

    long countByUserIdAndIsReadFalse(String userId);

    Optional<Notification> findByIdAndUserId(String id, String userId);

    @Modifying
    @Query("UPDATE Notification n SET n.isRead = true WHERE n.user.id = :userId AND n.isRead = false")
    void markAllAsRead(@Param("userId") String userId);
    boolean existsByUserIdAndTypeAndTitleAndCreatedAtBetween(String userId, NotificationType type,
                                                             String title, LocalDateTime start, LocalDateTime end);
    boolean existsByUserIdAndTypeAndTitleAndCreatedAtAfter(
            String userId,
            org.example.backend.enums.NotificationType type,
            String title,
            java.time.LocalDateTime after
    );
}
