package org.example.backend.dto.response.debt;

import lombok.*;
import lombok.experimental.FieldDefaults;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class DebtRepaymentResponse {
    String id;
    String debtLoanId;
    BigDecimal principalPaid;
    BigDecimal interestPaid;
    BigDecimal totalPaid;
    BigDecimal remainingAmountAfter;
    BigDecimal availableLimitAfter;
    String walletId;
    String walletName;
    String paymentMethod;
    LocalDateTime repaymentDate;
    String note;
    LocalDateTime createdAt;
}