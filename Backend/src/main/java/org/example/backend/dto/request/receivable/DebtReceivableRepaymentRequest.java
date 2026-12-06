package org.example.backend.dto.request.receivable;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import lombok.*;
import lombok.experimental.FieldDefaults;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class DebtReceivableRepaymentRequest {

    @NotNull(message = "Số tiền thu hồi không được để trống")
    @Positive(message = "Số tiền thu hồi phải lớn hơn 0")
    BigDecimal amount;

    @NotBlank(message = "Vui lòng chọn ví nhận tiền thu hồi")
    String walletId;

    LocalDateTime receivedDate;
    String note;
}