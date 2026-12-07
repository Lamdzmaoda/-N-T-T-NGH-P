package org.example.backend.dto.request.recurring;

import jakarta.validation.constraints.*;
import lombok.*;
import lombok.experimental.FieldDefaults;
import org.example.backend.enums.RecurringFrequency;
import org.example.backend.enums.TransactionType;

import java.math.BigDecimal;
import java.time.LocalDate;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class RecurringTransactionRequest {
    @NotBlank(message = "WALLET_REQUIRED")
    String walletId;

    // Bắt buộc với EXPENSE/INCOME, bỏ trống với TRANSFER (Service kiểm tra)
    String categoryId;

    // Bắt buộc với TRANSFER (Service kiểm tra)
    String destinationWalletId;

    @NotNull(message = "AMOUNT_REQUIRED")
    @DecimalMin(value = "0.0001", message = "AMOUNT_MUST_BE_GREATER_THAN_ZERO")
    BigDecimal amount;

    @NotNull(message = "TRANSACTION_TYPE_REQUIRED")
    TransactionType type;

    @NotNull(message = "Tần suất lặp không được để trống")
    RecurringFrequency frequency;

    LocalDate startDate;
    LocalDate endDate;

    @Min(value = 0, message = "REMINDER_DAYS_INVALID")
    @Max(value = 30, message = "REMINDER_DAYS_INVALID")
    Integer reminderDaysBefore;

    String note;
}