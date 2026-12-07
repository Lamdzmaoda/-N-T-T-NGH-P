package org.example.backend.dto.response.receivable;

import lombok.*;
import lombok.experimental.FieldDefaults;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class DebtReceivableRepaymentResponse {
    String id;
    String debtReceivableId;
    BigDecimal amountReceived;
    BigDecimal remainingAmountAfter;
    String walletId;
    String walletName;
    LocalDateTime receivedDate;
    String note;
    LocalDateTime createdAt;
}