package org.example.backend.dto.response.analytics;

import java.util.List;

public record ReportInsightsResponse(List<Insight> insights) {
    public record Insight(String title, String detail) {}
}
