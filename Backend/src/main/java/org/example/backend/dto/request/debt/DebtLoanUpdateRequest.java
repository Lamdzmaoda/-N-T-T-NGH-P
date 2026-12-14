package org.example.backend.dto.request.debt;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Positive;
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
public class DebtLoanUpdateRequest {
    @Size(max = 120, message = "Tên khoản vay tối đa 120 ký tự")
    String name;

    @Size(max = 100, message = "Tên bên cho vay tối đa 100 ký tự")
    String lenderName;

    @Positive(message = "Hạn mức tín dụng phải lớn hơn 0")
    BigDecimal principalAmount;

    @DecimalMin(value = "0.0", message = "Lãi suất không được âm")
    @DecimalMax(value = "500.0", message = "Lãi suất không hợp lệ")
    BigDecimal interestRate;

    @jakarta.validation.constraints.Positive(message = "Số tiền trả mỗi tháng phải lớn hơn 0")
    @jakarta.validation.constraints.Digits(integer = 15, fraction = 0, message = "Nhập số tiền nguyên tối đa 15 chữ số")
    BigDecimal monthlyPayment;
    boolean clearMonthlyPayment;
    LocalDate nextPaymentDate;
    boolean clearNextPaymentDate;

    LocalDate dueDate;
    String note;
    String bankName;
    String bankAccount;
    String bankAccountName;
}
