package org.example.backend.dto.response.analytics;

import lombok.Builder;
import lombok.Value;
import java.time.LocalDate;
import java.util.List;

@Value
@Builder
public class HealthResponse {
    LocalDate asOf;
    Integer score;
    String level;
    int earned;
    int available;
    boolean noOpenLoans;
    List<Criterion> criteria;

    public record Criterion(String name, int earned, int available, int weight, String detail, String rule) {}
}
