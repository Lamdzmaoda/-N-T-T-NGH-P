package org.example.backend.dto.request.analytics;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import lombok.*;
import lombok.experimental.FieldDefaults;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.Set;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class ForecastRequest {
    @Builder.Default int days = 30;
    @Builder.Default boolean livingCosts = true;
    @Builder.Default boolean smoothSpikes = true;
    boolean receivables;
    boolean savings;
    @Builder.Default
    @NotNull(message = "FORECAST_INVALID")
    @Size(max = 100, message = "FORECAST_INVALID")
    Set<String> loanIds = Set.of();

    @Builder.Default
    @NotNull(message = "FORECAST_INVALID")
    @PositiveOrZero(message = "FORECAST_INVALID")
    @Digits(integer = 15, fraction = 0, message = "FORECAST_INVALID")
    BigDecimal reserve = BigDecimal.ZERO;

    @Valid Expense expense;

    public record Expense(
            @NotBlank(message = "FORECAST_INVALID") @Size(max = 100, message = "FORECAST_INVALID") String name,
            @NotNull(message = "FORECAST_INVALID") LocalDate date,
            @NotNull(message = "FORECAST_INVALID") @Positive(message = "FORECAST_INVALID")
            @Digits(integer = 15, fraction = 0, message = "FORECAST_INVALID") BigDecimal amount) {}
}
