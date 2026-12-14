package org.example.backend.dto.response.admin;

import lombok.*;
import lombok.experimental.FieldDefaults;

import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class AdminSystemHealthResponse {
    String status;            // UP | WARNING | DOWN
    boolean databaseUp;
    long databaseLatencyMs;
    double heapUsedMb;
    double heapMaxMb;
    double heapUsagePercent;
    int availableProcessors;
    long uptimeSeconds;
    String applicationName;
    String activeProfile;
    String javaVersion;
    LocalDateTime serverTime;
}