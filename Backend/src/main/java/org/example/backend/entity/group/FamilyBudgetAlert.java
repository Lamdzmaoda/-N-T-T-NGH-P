package org.example.backend.entity.group;

import jakarta.persistence.*;
import lombok.*;
import org.example.backend.enums.FamilyCategory;
import java.time.LocalDate;

@Entity
@Table(name = "family_budget_alerts", uniqueConstraints =
@UniqueConstraint(name = "uk_family_budget_alert",
        columnNames = {"group_id", "month_start", "family_category"}))
@Getter
@NoArgsConstructor
public class FamilyBudgetAlert {
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private String id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "group_id", nullable = false)
    private ExpenseGroup group;

    @Column(name = "month_start", nullable = false)
    private LocalDate monthStart;

    @Enumerated(EnumType.STRING)
    @Column(name = "family_category", nullable = false, length = 32)
    private FamilyCategory familyCategory;

    @Column(nullable = false)
    private int highestLevel;

    public FamilyBudgetAlert(ExpenseGroup group, LocalDate monthStart, FamilyCategory category) {
        this.group = group;
        this.monthStart = monthStart;
        this.familyCategory = category;
    }

    public boolean advance(int level) {
        if (level <= highestLevel) return false;
        highestLevel = level;
        return true;
    }
}