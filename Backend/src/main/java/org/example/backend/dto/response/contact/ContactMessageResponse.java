package org.example.backend.dto.response.contact;

import lombok.*;
import lombok.experimental.FieldDefaults;
import org.example.backend.enums.ContactStatus;

import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class ContactMessageResponse {
    String id;
    String name;
    String email;
    String subject;
    Integer rating;
    String message;
    ContactStatus status;
    String adminNote;
    String handledBy;
    String ipAddress;
    String userAgent;
    LocalDateTime create_at;
    LocalDateTime update_at;
}
