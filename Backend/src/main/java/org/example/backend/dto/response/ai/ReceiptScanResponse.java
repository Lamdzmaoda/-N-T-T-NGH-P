package org.example.backend.dto.response.ai;

import lombok.*;
import lombok.experimental.FieldDefaults;
import java.math.BigDecimal;
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class ReceiptScanResponse {
    BigDecimal amount;
    String merchantName;
    String note;
    String suggestedCategoryId;
    String suggestedCategoryName;
    String transactionDate;
}
