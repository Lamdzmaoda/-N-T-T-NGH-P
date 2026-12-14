package org.example.backend.dto.request.debt;

import jakarta.validation.constraints.*;
import lombok.*;
import lombok.experimental.FieldDefaults;
import org.example.backend.enums.DebtLoanType;

import java.math.BigDecimal;
import java.time.LocalDate;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class DebtLoanRequest {

    @NotBlank(message = "Tên khoản vay không được để trống")
    @Size(max = 120, message = "Tên khoản vay tối đa 120 ký tự")
    String name;

    @NotBlank(message = "Tên ngân hàng hoặc bên cho vay không được để trống")
    @Size(max = 100, message = "Tên bên cho vay tối đa 100 ký tự")
    String lenderName;

    @NotNull(message = "Loại khoản vay không được để trống")
    DebtLoanType type; // CREDIT_LINE hoặc TERM_LOAN

    @NotNull(message = "Số tiền gốc / hạn mức không được để trống")
    @Positive(message = "Số tiền gốc / hạn mức phải lớn hơn 0")
    BigDecimal principalAmount;

    // Với CREDIT_LINE: dư nợ đã dùng ban đầu (mặc định 0).
    // Với TERM_LOAN (nếu là nợ cũ): số nợ còn lại hiện tại (mặc định = principalAmount).
    @DecimalMin(value = "0.0", message = "Dư nợ ban đầu không được âm")
    BigDecimal initialRemainingAmount;

    @NotNull(message = "Lãi suất không được để trống")
    @DecimalMin(value = "0.0", message = "Lãi suất không được âm")
    @DecimalMax(value = "500.0", message = "Lãi suất không hợp lệ")
    BigDecimal interestRate; // % / năm

    @jakarta.validation.constraints.Positive(message = "Số tiền trả mỗi tháng phải lớn hơn 0")
    @jakarta.validation.constraints.Digits(integer = 15, fraction = 0, message = "Nhập số tiền nguyên tối đa 15 chữ số")
    BigDecimal monthlyPayment;
    LocalDate nextPaymentDate;

    // Với TERM_LOAN: true = khoản vay mới còn tiền trong ví vay để chi tiêu; false = nợ cũ đã tiêu hết
    Boolean disburseToWallet;

    String disbursementWalletId;

    LocalDate dueDate;
    String note;
    String bankName;
    String bankAccount;
    String bankAccountName;
}
