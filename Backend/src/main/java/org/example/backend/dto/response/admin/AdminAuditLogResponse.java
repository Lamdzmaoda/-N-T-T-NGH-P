package org.example.backend.dto.response.admin;

import lombok.*;
import lombok.experimental.FieldDefaults;

import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class AdminAuditLogResponse {
    String id;
    String actorId;
    String actorUsername;
    String actorEmail;
    String action;
    String targetType;
    String targetId;
    String targetLabel;
    String detail;
    String ipAddress;
    String userAgent;
    LocalDateTime create_at;
}
