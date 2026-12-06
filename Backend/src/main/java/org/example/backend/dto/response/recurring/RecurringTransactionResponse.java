package org.example.backend.dto.response.recurring;

import lombok.*;
import lombok.experimental.FieldDefaults;
import org.example.backend.enums.RecurringFrequency;
import org.example.backend.enums.TransactionType;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class RecurringTransactionResponse {
    String id;
    String walletId;
    String walletName;
    String destinationWalletId;
    String destinationWalletName;
    String categoryId;
    String categoryName;
    String categoryColor;
    String categoryIcon;
    TransactionType type;
    BigDecimal amount;
    String note;
    RecurringFrequency frequency;
    LocalDate startDate;
    LocalDate nextRunDate;
    LocalDate lastRunDate;
    LocalDate endDate;
    Integer reminderDaysBefore;
    Boolean isActive;
    LocalDateTime createdAt;
}