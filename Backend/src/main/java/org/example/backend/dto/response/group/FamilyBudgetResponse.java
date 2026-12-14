package org.example.backend.dto.response.group;

import lombok.*;
import lombok.experimental.FieldDefaults;
import org.example.backend.enums.FamilyCategory;
import org.example.backend.enums.FamilyBudgetStatus;
import java.math.BigDecimal;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class FamilyBudgetResponse {
    FamilyCategory familyCategory;
    String month;
    BigDecimal amount;
    String budgetId;
    Long version;
    BigDecimal spent;
    BigDecimal remaining;
    FamilyBudgetStatus status;
}