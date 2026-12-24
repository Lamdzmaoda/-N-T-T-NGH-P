package org.example.backend.entity.receivable;

import jakarta.persistence.*;
import lombok.*;
import lombok.experimental.FieldDefaults;
import org.example.backend.entity.User.User;
import org.example.backend.enums.ReceivableStatus;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "debt_receivables", indexes = {
        @Index(name = "idx_receivable_user_active", columnList = "user_id, is_active")
})
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class DebtReceivable {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    String id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    User user;

    @Column(nullable = false, length = 120)
    String name; // VD: Cho An vay mua xe

    @Column(name = "borrower_name", nullable = false, length = 100)
    String borrowerName; // Tên người vay

    // Số tiền gốc đã cho vay
    @Column(name = "principal_amount", nullable = false, precision = 19, scale = 4)
    BigDecimal principalAmount;

    // Số gốc còn phải thu
    @Column(name = "remaining_amount", nullable = false, precision = 19, scale = 4)
    BigDecimal remainingAmount;


    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    @Builder.Default
    ReceivableStatus status = ReceivableStatus.ACTIVE;

    @Column(name = "lent_date")
    LocalDate lentDate;

    @Column(name = "due_date")
    LocalDate dueDate;

    @Column(columnDefinition = "TEXT")
    String note;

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