package org.example.backend.dto.request.receivable;

import jakarta.validation.constraints.*;
import lombok.*;
import lombok.experimental.FieldDefaults;

import java.math.BigDecimal;
import java.time.LocalDate;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class DebtReceivableRequest {

    @NotBlank(message = "Tên khoản cho vay không được để trống")
    @Size(max = 120, message = "Tên khoản cho vay tối đa 120 ký tự")
    String name;

    @NotBlank(message = "Tên người vay không được để trống")
    @Size(max = 100, message = "Tên người vay tối đa 100 ký tự")
    String borrowerName;

    @NotNull(message = "Số tiền cho vay không được để trống")
    @Positive(message = "Số tiền cho vay phải lớn hơn 0")
    BigDecimal principalAmount;

    @NotBlank(message = "Vui lòng chọn ví nguồn để cho vay")
    String sourceWalletId;

    LocalDate lentDate;
    LocalDate dueDate;
    String note;
}