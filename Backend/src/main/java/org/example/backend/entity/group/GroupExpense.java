package org.example.backend.entity.group;

import jakarta.persistence.*;
import lombok.*;
import lombok.experimental.FieldDefaults;
import org.example.backend.enums.ExpenseGroupType;
import org.example.backend.enums.GroupSplitMode;
import org.hibernate.annotations.BatchSize;
import org.hibernate.annotations.CreationTimestamp;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

@Table(name = "group_expenses", uniqueConstraints = {
        @UniqueConstraint(name = "uk_group_expense_request", columnNames = {"group_id", "payer_id", "request_id"})},
        indexes = @Index(name = "idx_group_expense_list", columnList = "group_id, is_deleted, spent_on"))
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
@Entity
public class GroupExpense {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    String id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "group_id", nullable = false)
    ExpenseGroup group;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "payer_id", nullable = false)
    ExpenseGroupMember payer;

    @Column(name = "request_id", nullable = false, length = 36)
    String requestId;

    @Column(nullable = false, length = 120)
    String name;

    @Column(name = "spent_on", nullable = false)
    LocalDate spentOn;

    @Column(nullable = false, precision = 19, scale = 0)
    BigDecimal amount;

    @Enumerated(EnumType.STRING)
    @Column(name = "split_mode", nullable = false, length = 16)
    GroupSplitMode splitMode;

    @Builder.Default
    @OneToMany(mappedBy = "expense", cascade = CascadeType.PERSIST)
    @OrderBy("id ASC")
    @BatchSize(size = 20)
    List<GroupExpenseShare> shares = new ArrayList<>();

    @Column(name = "is_deleted", nullable = false)
    boolean isDeleted;

    @Column(name = "voided_by_name", length = 120)
    String voidedByName;

    @Column(name = "voided_at")
    Instant voidedAt;



    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    Instant createdAt;

}