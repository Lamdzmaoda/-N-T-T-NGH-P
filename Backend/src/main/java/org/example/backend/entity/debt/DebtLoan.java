package org.example.backend.entity.debt;

import jakarta.persistence.*;
import lombok.*;
import lombok.experimental.FieldDefaults;
import org.example.backend.entity.User.User;
import org.example.backend.entity.Wallet;
import org.example.backend.enums.DebtLoanStatus;
import org.example.backend.enums.DebtLoanType;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "debt_loans", indexes = {
        @Index(name = "idx_debt_user_active", columnList = "user_id, is_active")
})
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class DebtLoan {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    String id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    User user;

    @OneToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "wallet_id")
    Wallet wallet;
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "disbursement_wallet_id")
    Wallet disbursementWallet;
    @Column(nullable = false, length = 120)
    String name; // VD: Thẻ tín dụng VPBank, Vay mua xe

    @Column(name = "lender_name", nullable = false, length = 100)
    String lenderName; // Tên ngân hàng / bên cho vay

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    DebtLoanType type; // CREDIT_LINE hoặc TERM_LOAN

    // Hạn mức (với CREDIT_LINE) hoặc Số tiền vay gốc ban đầu (với TERM_LOAN)
    @Column(name = "principal_amount", nullable = false, precision = 19, scale = 4)
    BigDecimal principalAmount;

    // Dư nợ gốc còn phải trả
    @Column(name = "remaining_amount", nullable = false, precision = 19, scale = 4)
    BigDecimal remainingAmount;

    // Lãi suất %/năm (VD: 18.50)
    @Builder.Default
    @Column(name = "interest_rate", nullable = false, precision = 6, scale = 2)
    BigDecimal interestRate = BigDecimal.ZERO;

    @Column(name = "monthly_payment", precision = 15, scale = 0)
    BigDecimal monthlyPayment;

    @Column(name = "next_payment_date")
    LocalDate nextPaymentDate;

    @Column(name = "installment_day")
    Integer installmentDay;

    @Column(name = "installment_paid", precision = 19, scale = 4)
    BigDecimal installmentPaid;

    // Chỉ dùng cho TERM_LOAN: true = còn tiền giải ngân vào ví để tiêu, false = nợ cũ đã tiêu hết
    @Builder.Default
    @Column(name = "disburse_to_wallet", nullable = false)
    Boolean disburseToWallet = true;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    @Builder.Default
    DebtLoanStatus status = DebtLoanStatus.ACTIVE;

    @Column(name = "due_date")
    LocalDate dueDate;

    @Column(columnDefinition = "TEXT")
    String note;

    // Thông tin ngân hàng nhận tiền trả nợ để sinh VietQR Napas 247
    @Column(name = "bank_name", length = 50)
    String bankName;

    @Column(name = "bank_account", length = 50)
    String bankAccount;

    @Column(name = "bank_account_name", length = 100)
    String bankAccountName;

    @Builder.Default
    @Column(name = "is_active", nullable = false)
    Boolean isActive = true;

    @CreationTimestamp
    @Column(name = "created_at", updatable = false)
    LocalDateTime createdAt;

    @UpdateTimestamp
    @Column(name = "updated_at")
    LocalDateTime updatedAt;
}
