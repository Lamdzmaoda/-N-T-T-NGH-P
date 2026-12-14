package org.example.backend.dto.response.group;

import lombok.*;
import lombok.experimental.FieldDefaults;
import java.math.BigDecimal;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class FamilySummaryResponse {
    String month;
    boolean canManageBudget;
    BigDecimal totalSpent;
    BigDecimal totalBudget;
    BigDecimal remaining;
    BigDecimal unbudgetedSpent;
    List<FamilyBudgetResponse> categories;
    List<FamilyMemberTotalResponse> members;
}