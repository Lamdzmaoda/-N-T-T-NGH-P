package org.example.backend.dto.response.ai;

import com.fasterxml.jackson.annotation.JsonInclude;
import lombok.*;
import lombok.experimental.FieldDefaults;
import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
@JsonInclude(JsonInclude.Include.NON_NULL)
public class AiChatResponse {
    String sessionId;
    String sessionTitle;
    String reply;
    TransactionDraftDto draft;
    LocalDateTime timestamp;
    Boolean truncated;
}
