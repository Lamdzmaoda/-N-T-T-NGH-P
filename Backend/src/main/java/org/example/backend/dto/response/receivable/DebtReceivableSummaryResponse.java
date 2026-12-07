package org.example.backend.dto.response.receivable;

import lombok.*;
import lombok.experimental.FieldDefaults;

import java.math.BigDecimal;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class DebtReceivableSummaryResponse {
    BigDecimal totalOutstanding;      // Tổng còn phải thu
    BigDecimal totalPrincipal;        // Tổng gốc đã cho vay
    long activeCount;
    long overdueCount;
}