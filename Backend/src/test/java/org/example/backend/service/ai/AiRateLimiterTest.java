package org.example.backend.service.ai;

import org.junit.jupiter.api.Test;

import java.time.Instant;
import java.time.LocalDate;

import static org.junit.jupiter.api.Assertions.assertEquals;

class AiRateLimiterTest {
    @Test
    void quotaDayChangesAtSevenInVietnam() {
        assertEquals(LocalDate.of(2026, 12, 12),
                AiRateLimiter.quotaDate(Instant.parse("2026-12-12T23:59:59Z")));
        assertEquals(LocalDate.of(2026, 12, 13),
                AiRateLimiter.quotaDate(Instant.parse("2026-12-13T00:00:00Z")));
    }
}
