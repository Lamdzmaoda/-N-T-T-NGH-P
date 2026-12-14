package org.example.backend.repository.group;

import org.example.backend.entity.group.FamilyBudgetAlert;
import org.example.backend.enums.FamilyCategory;
import org.springframework.data.jpa.repository.JpaRepository;
import java.time.LocalDate;
import java.util.Optional;

public interface FamilyBudgetAlertRepository extends JpaRepository<FamilyBudgetAlert, String> {
    Optional<FamilyBudgetAlert> findByGroup_IdAndGroup_IsDeletedFalseAndMonthStartAndFamilyCategory(
            String groupId, LocalDate monthStart, FamilyCategory category);
}