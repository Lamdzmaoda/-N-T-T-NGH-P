package org.example.backend.entity.receivable;

import jakarta.persistence.*;
import lombok.*;
import lombok.experimental.FieldDefaults;
import org.hibernate.annotations.CreationTimestamp;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "debt_receivable_repayments")
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class DebtReceivableRepayment {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    String id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "debt_receivable_id", nullable = false)
    DebtReceivable debtReceivable;

    @Column(name = "amount_received", nullable = false, precision = 19, scale = 4)
    BigDecimal amountReceived;

    @Column(name = "wallet_id", length = 36)
    String walletId;

    @Column(name = "wallet_name", length = 100)
    String walletName;

    @Column(name = "received_date", nullable = false)
    LocalDateTime receivedDate;

    @Column(columnDefinition = "TEXT")
    String note;

    @CreationTimestamp
    @Column(name = "created_at", updatable = false)
    LocalDateTime createdAt;
}