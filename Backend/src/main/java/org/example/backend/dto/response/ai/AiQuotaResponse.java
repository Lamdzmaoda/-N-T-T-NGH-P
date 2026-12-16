package org.example.backend.dto.response.ai;

import lombok.*;
import lombok.experimental.FieldDefaults;

import java.time.LocalDate;
import java.time.OffsetDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class AiQuotaResponse {
    LocalDate usageDate;
    int dailyChatLimit;
    int dailyChatUsed;
    int dailyChatRemaining;
    int dailyScanLimit;
    int dailyScanUsed;
    int dailyScanRemaining;
    int dailyTokenUsagePercent;
    OffsetDateTime resetsAt;
}
