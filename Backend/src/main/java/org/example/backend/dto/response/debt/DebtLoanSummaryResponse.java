package org.example.backend.dto.response.debt;

import lombok.*;
import lombok.experimental.FieldDefaults;

import java.math.BigDecimal;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class DebtLoanSummaryResponse {
    BigDecimal totalRemainingDebt;
    BigDecimal totalPrincipalOrLimit;
    BigDecimal totalAvailableCredit;
    BigDecimal estimatedMonthlyInterest;
    long activeCount;
    long overdueCount;
}