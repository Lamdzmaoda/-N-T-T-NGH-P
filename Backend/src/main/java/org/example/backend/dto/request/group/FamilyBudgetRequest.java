package org.example.backend.dto.request.group;

import lombok.*;
import lombok.experimental.FieldDefaults;
import jakarta.validation.constraints.*;
import java.math.BigDecimal;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class FamilyBudgetRequest {
    @NotNull(message = "FAMILY_LIMIT_INVALID")
    @Positive(message = "FAMILY_LIMIT_INVALID")
    @Digits(integer = 15, fraction = 0, message = "FAMILY_LIMIT_INVALID")
    BigDecimal amount;

    String budgetId;

    @PositiveOrZero(message = "FAMILY_LIMIT_STALE")
    Long version;
}