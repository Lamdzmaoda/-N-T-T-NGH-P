package org.example.backend.entity.group;

import jakarta.persistence.*;
import lombok.*;
import lombok.experimental.FieldDefaults;
import org.example.backend.enums.FamilyCategory;
import java.math.BigDecimal;
import java.time.LocalDate;

@Entity
@Table(name = "family_budgets",
        uniqueConstraints = @UniqueConstraint(name = "uk_family_budget_month",
                columnNames = {"group_id", "month_start", "family_category"}))
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class FamilyBudget {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    String id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "group_id", nullable = false)
    ExpenseGroup group;

    @Enumerated(EnumType.STRING)
    @Column(name = "family_category", nullable = false, length = 32)
    FamilyCategory familyCategory;

    @Column(name = "month_start", nullable = false)
    LocalDate monthStart;

    @Column(nullable = false, precision = 19, scale = 4)
    BigDecimal amount;

    @Version
    Long version;
}