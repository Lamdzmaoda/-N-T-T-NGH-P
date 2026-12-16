package org.example.backend.dto.response.debt;

import com.fasterxml.jackson.annotation.JsonInclude;
import lombok.*;
import lombok.experimental.FieldDefaults;
import org.example.backend.enums.DebtLoanStatus;
import org.example.backend.enums.DebtLoanType;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
@JsonInclude(JsonInclude.Include.NON_NULL)
public class DebtLoanResponse {
    String id;
    String walletId;
    String walletName;
    Boolean walletActive;
    String disbursementWalletId;
    String disbursementWalletName;
    String name;
    String lenderName;
    DebtLoanType type;
    BigDecimal principalAmount;
    BigDecimal remainingAmount;
    BigDecimal availableLimit; // Số dư khả dụng còn lại trong Ví CREDIT để tiêu
    BigDecimal interestRate;

    BigDecimal monthlyPayment;
    LocalDate nextPaymentDate;
    BigDecimal currentInstallmentRemaining;
    BigDecimal estimatedMonthlyInterest;
    Boolean disburseToWallet;
    DebtLoanStatus status;
    LocalDate dueDate;
    String note;
    String bankName;
    String bankAccount;
    String bankAccountName;
    boolean overdue;
    LocalDateTime createdAt;
}
