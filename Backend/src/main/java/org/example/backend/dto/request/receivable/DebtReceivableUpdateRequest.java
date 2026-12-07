package org.example.backend.dto.request.receivable;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Size;
import lombok.*;
import lombok.experimental.FieldDefaults;

import java.math.BigDecimal;
import java.time.LocalDate;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class DebtReceivableUpdateRequest {
    @Size(max = 120, message = "Tên khoản cho vay tối đa 120 ký tự")
    String name;

    @Size(max = 100, message = "Tên người vay tối đa 100 ký tự")
    String borrowerName;

    LocalDate dueDate;
    String note;
}