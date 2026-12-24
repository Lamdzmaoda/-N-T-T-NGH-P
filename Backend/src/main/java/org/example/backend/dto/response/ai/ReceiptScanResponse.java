package org.example.backend.dto.response.ai;

import lombok.*;
import lombok.experimental.FieldDefaults;
import java.math.BigDecimal;
import java.util.List;
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class ReceiptScanResponse {
    Boolean isFinancialDocument;
    String nonReceiptReason;
    BigDecimal amount;
    String merchantName;
    String note;
    String suggestedCategoryId;
    String suggestedCategoryName;
    String transactionDate;
    String sessionId;
    String sessionTitle;
    List<ReceiptItemDto> items;
}
