package org.example.backend.entity.recurring;

import jakarta.persistence.*;
import lombok.*;
import lombok.experimental.FieldDefaults;
import org.example.backend.entity.Category;
import org.example.backend.entity.User.User;
import org.example.backend.entity.Wallet;
import org.example.backend.enums.RecurringFrequency;
import org.example.backend.enums.TransactionType;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "recurring_transactions", indexes = {
        @Index(name = "idx_recurring_due", columnList = "is_active, is_deleted, next_run_date"),
        @Index(name = "idx_recurring_user", columnList = "user_id, is_deleted")
})
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class RecurringTransaction {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    String id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    User user;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "wallet_id", nullable = false)
    Wallet wallet;

    // Danh mục: bắt buộc với EXPENSE/INCOME, null với TRANSFER
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "category_id")
    Category category;

    // Ví nhận tiền: chỉ dùng khi type = TRANSFER
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "destination_wallet_id")
    Wallet destinationWallet;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    TransactionType type;

    @Column(nullable = false, precision = 19, scale = 4)
    BigDecimal amount;

    @Column(columnDefinition = "TEXT")
    String note;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    RecurringFrequency frequency;

    @Column(name = "start_date", nullable = false)
    LocalDate startDate;

    @Column(name = "next_run_date", nullable = false)
    LocalDate nextRunDate;

    @Column(name = "last_run_date")
    LocalDate lastRunDate;

    @Column(name = "end_date")
    LocalDate endDate;

    @Column(name = "reminder_days_before")
    Integer reminderDaysBefore;

    @Builder.Default
    @Column(name = "is_active", nullable = false)
    Boolean isActive = true;

    @Builder.Default
    @Column(name = "is_deleted", nullable = false)
    Boolean isDeleted = false;

    @CreationTimestamp
    @Column(name = "created_at", updatable = false)
    LocalDateTime createdAt;

    @UpdateTimestamp
    @Column(name = "updated_at")
    LocalDateTime updatedAt;
}