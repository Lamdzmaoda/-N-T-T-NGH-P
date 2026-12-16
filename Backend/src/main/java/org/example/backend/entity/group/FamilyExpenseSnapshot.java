package org.example.backend.entity.group;

import jakarta.persistence.*;
import lombok.*;
import lombok.experimental.FieldDefaults;
import org.example.backend.enums.FamilyCategory;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "family_expense_snapshots", indexes =
        @Index(name = "idx_family_snapshot_month", columnList = "group_id, spent_at"))
@Getter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class FamilyExpenseSnapshot {
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    String id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "group_id", nullable = false)
    ExpenseGroup group;

    @Column(nullable = false, unique = true, length = 64)
    String fingerprint;

    @Column(nullable = false)
    String departureId;

    @Column(nullable = false)
    String displayName;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 32)
    FamilyCategory familyCategory;

    @Column(nullable = false, precision = 19, scale = 4)
    BigDecimal amount;

    @Column(name = "spent_at", nullable = false)
    LocalDateTime spentAt;
}
