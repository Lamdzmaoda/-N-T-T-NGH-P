package org.example.backend.dto.response.ai;

import lombok.*;
import lombok.experimental.FieldDefaults;
import java.math.BigDecimal;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class TransactionDraftDto {
    String type; // "EXPENSE" | "INCOME"
    BigDecimal amount;
    String walletId;
    String walletName;
    String categoryId;
    String categoryName;
    String note;
    String transactionDate; // yyyy-MM-ddTHH:mm:ss
    Boolean sufficientBalance;
    String warningMessage;
}
