package org.example.backend.dto.response.admin;

import lombok.*;
import lombok.experimental.FieldDefaults;

import java.math.BigDecimal;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class AdminTransactionPointResponse {
    int year;
    int month;
    String period;
    BigDecimal income;
    BigDecimal expense;
    long transactionCount;
    BigDecimal netAmount;
}