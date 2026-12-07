package org.example.backend.dto.request.budget;

import jakarta.validation.constraints.*;
import lombok.*;
import lombok.experimental.FieldDefaults;

import java.math.BigDecimal;

@Data
@AllArgsConstructor
@NoArgsConstructor
@Builder
@FieldDefaults(level = AccessLevel.PRIVATE)
public class BudgetRequest {
    @NotBlank(message = "CATEGORY_REQUIRED")
    String categoryId;
    @NotNull(message = "AMOUNT_REQUIRED")
    @DecimalMin(value = "1000", message = "AMOUNT_MUST_BE_GREATER_THAN_ZERO")
    BigDecimal amount; // Hạn mức (tối thiểu 1.000 đ)

    @Min(value = 1, message = "Tháng áp dụng phải từ 1 đến 12")
    @Max(value = 12, message = "Tháng áp dụng phải từ 1 đến 12")
    Integer month; // Tháng (nếu client không truyền thì lấy tháng hiện tại)

    @Min(value = 2000, message = "Năm áp dụng không hợp lệ")
    @Max(value = 2100, message = "Năm áp dụng không hợp lệ")
    Integer year;  // Năm (nếu client không truyền thì lấy năm hiện tại)
}
