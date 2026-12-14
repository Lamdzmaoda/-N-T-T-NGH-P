package org.example.backend.dto.request.debt;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import lombok.*;
import lombok.experimental.FieldDefaults;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.time.LocalDate;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class DebtRepaymentRequest {

    @DecimalMin(value = "0.0", message = "Tiền trả gốc không được âm")
    BigDecimal principalPaid;

    @DecimalMin(value = "0.0", message = "Tiền trả lãi không được âm")
    BigDecimal interestPaid;

    @NotBlank(message = "Vui lòng chọn ví thanh toán để trả nợ")
    String paymentWalletId;

    String paymentMethod;
    LocalDateTime repaymentDate;
    LocalDate installmentDate;
    String note;
}
