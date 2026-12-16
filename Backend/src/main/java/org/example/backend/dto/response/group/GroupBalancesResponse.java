package org.example.backend.dto.response.group;

import java.math.BigDecimal;
import java.util.List;
import lombok.*;
import lombok.experimental.FieldDefaults;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class GroupBalancesResponse {
    BigDecimal totalSpent;
    BigDecimal totalConfirmedSettled;
    BigDecimal totalPendingSettlement;
    BigDecimal totalOutstanding;
    List<GroupBalanceResponse> balances;
    List<GroupSuggestedPaymentResponse> suggestions;
}