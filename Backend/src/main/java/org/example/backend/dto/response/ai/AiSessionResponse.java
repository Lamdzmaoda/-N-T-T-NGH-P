package org.example.backend.dto.response.ai;

import lombok.*;
import lombok.experimental.FieldDefaults;

import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class AiSessionResponse {
    String id;
    String title;
    LocalDateTime lastMessageAt;
    LocalDateTime createdAt;
}