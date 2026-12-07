package org.example.backend.entity.debt;

import jakarta.persistence.*;
import lombok.*;
import lombok.experimental.FieldDefaults;
import org.hibernate.annotations.CreationTimestamp;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "debt_repayments")
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class DebtRepayment {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    String id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "debt_loan_id", nullable = false)
    DebtLoan debtLoan;

    @Column(name = "principal_paid", nullable = false, precision = 19, scale = 4)
    BigDecimal principalPaid;

    @Column(name = "interest_paid", nullable = false, precision = 19, scale = 4)
    BigDecimal interestPaid;

    @Column(name = "total_paid", nullable = false, precision = 19, scale = 4)
    BigDecimal totalPaid;

    @Column(name = "wallet_id", length = 36)
    String walletId;

    @Column(name = "wallet_name", length = 100)
    String walletName;

    @Column(name = "repayment_date", nullable = false)
    LocalDateTime repaymentDate;

    @Column(name = "payment_method", length = 50)
    String paymentMethod;

    @Column(columnDefinition = "TEXT")
    String note;

    @CreationTimestamp
    @Column(name = "created_at", updatable = false)
    LocalDateTime createdAt;
}