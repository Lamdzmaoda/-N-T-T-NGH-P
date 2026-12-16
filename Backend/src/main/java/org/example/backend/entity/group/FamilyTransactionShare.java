package org.example.backend.entity.group;

import jakarta.persistence.*;
import lombok.*;
import lombok.experimental.FieldDefaults;
import org.example.backend.enums.FamilyCategory;
import org.example.backend.entity.Transaction;
import org.hibernate.annotations.CreationTimestamp;

import java.time.Instant;

@Entity
@Table(name = "family_transaction_shares",
        uniqueConstraints = @UniqueConstraint(name = "uk_family_share_tx",
                columnNames = "transaction_id"),
        indexes = @Index(name = "idx_family_share_category",
                columnList = "group_id, family_category"))
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class FamilyTransactionShare {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    String id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "group_id", nullable = false)
    ExpenseGroup group;

    @Enumerated(EnumType.STRING)
    @Column(name = "family_category", nullable = false, length = 32)
    FamilyCategory familyCategory;

    @OneToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "transaction_id", nullable = false)
    Transaction transaction;

    @CreationTimestamp
    @Column(name = "shared_at", nullable = false, updatable = false)
    Instant sharedAt;
}