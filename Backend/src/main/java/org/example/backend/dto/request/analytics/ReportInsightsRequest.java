package org.example.backend.dto.request.analytics;

import jakarta.validation.constraints.NotNull;

import java.time.YearMonth;

public record ReportInsightsRequest(@NotNull YearMonth current, @NotNull YearMonth previous) {}
