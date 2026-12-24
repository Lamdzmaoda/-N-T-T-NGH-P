package org.example.backend.dto.response.receivable;

import com.fasterxml.jackson.annotation.JsonInclude;
import lombok.*;
import lombok.experimental.FieldDefaults;
import org.example.backend.enums.ReceivableStatus;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
@JsonInclude(JsonInclude.Include.NON_NULL)
public class DebtReceivableResponse {
    String id;
    String name;
    String borrowerName;
    BigDecimal principalAmount;
    BigDecimal remainingAmount;
    ReceivableStatus status;
    LocalDate lentDate;
    LocalDate dueDate;
    String note;
    boolean overdue;
    LocalDateTime createdAt;
}