package org.example.backend.entity.audit;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import lombok.experimental.FieldDefaults;
import org.hibernate.annotations.CreationTimestamp;

import java.time.LocalDateTime;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
@Entity
@Table(name = "audit_log", indexes = {
        @Index(name = "idx_audit_log_action", columnList = "action"),
        @Index(name = "idx_audit_log_created_at", columnList = "create_at")
})
public class AuditLog {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    String id;

    // Người thực hiện hành động
    String actorId;
    String actorUsername;
    String actorEmail;

    // Hành động: USER_LOCK, ROLE_UPDATE, ...
    @Column(nullable = false, length = 64)
    String action;

    // Đối tượng bị tác động: USER, ROLE, PERMISSION
    @Column(length = 64)
    String targetType;

    @Column(length = 64)
    String targetId;

    // Nhãn dễ đọc: email người dùng, tên vai trò...
    @Column(length = 255)
    String targetLabel;

    @Column(columnDefinition = "TEXT")
    String detail;

    String ipAddress;

    @Column(length = 512)
    String userAgent;

    @CreationTimestamp
    LocalDateTime create_at;
}
