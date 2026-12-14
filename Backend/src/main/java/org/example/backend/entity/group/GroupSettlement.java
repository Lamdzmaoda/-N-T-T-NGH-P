package org.example.backend.entity.group;

import jakarta.persistence.*;
import lombok.*;
import lombok.experimental.FieldDefaults;
import org.example.backend.enums.GroupSettlementStatus;
import org.hibernate.annotations.CreationTimestamp;

import java.math.BigDecimal;
import java.time.Instant;

@Table(name = "group_settlements", uniqueConstraints = {
        @UniqueConstraint(name = "uk_group_settlement_request",
                columnNames = {"group_id", "from_member_id", "request_id"})
}, indexes = @Index(name = "idx_group_settlement_status", columnList = "group_id, status"))
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
@Entity
public class GroupSettlement {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    String id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "group_id", nullable = false)
    ExpenseGroup group;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "from_member_id", nullable = false)
    ExpenseGroupMember fromMember;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "to_member_id", nullable = false)
    ExpenseGroupMember toMember;

    @Column(name = "request_id", nullable = false, length = 36)
    String requestId;

    @Column(nullable = false, precision = 19, scale = 0)
    BigDecimal amount;

    @Column(name = "from_wallet_id", length = 36)
    String fromWalletId;

    @Column(name = "to_wallet_id", length = 36)
    String toWalletId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 16)
    GroupSettlementStatus status;

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    Instant createdAt;

    @Column(name = "reviewed_at")
    Instant reviewedAt;

}