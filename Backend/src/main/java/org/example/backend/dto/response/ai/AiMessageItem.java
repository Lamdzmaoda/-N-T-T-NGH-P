package org.example.backend.dto.response.ai;

import lombok.*;
import lombok.experimental.FieldDefaults;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class AiMessageItem {
    String role; // "user" | "assistant"
    String content;
}