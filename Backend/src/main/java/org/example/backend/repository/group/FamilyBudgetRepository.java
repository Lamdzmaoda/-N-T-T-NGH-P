package org.example.backend.repository.group;

import jakarta.persistence.LockModeType;
import org.example.backend.entity.group.FamilyBudget;
import org.example.backend.enums.FamilyCategory;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface FamilyBudgetRepository extends JpaRepository<FamilyBudget, String> {

    String MONTH_SCOPE = """
             from FamilyBudget b join b.group g
             where g.id = :groupId and b.monthStart = :monthStart
              and g.isDeleted = false
              and g.groupType = org.example.backend.enums.ExpenseGroupType.FAMILY_FINANCE
              and exists (
                  select viewer.id from ExpenseGroupMember viewer
                  where viewer.expenseGroup = g and viewer.user.id = :viewerId
                    and viewer.status = ACTIVE
              )
            """;

    @Query("select b " + MONTH_SCOPE + " order by b.familyCategory")
    List<FamilyBudget> findMonth(
            @Param("groupId") String groupId,
            @Param("viewerId") String viewerId,
            @Param("monthStart") LocalDate monthStart);

    @Query("select coalesce(sum(b.amount), 0) " + MONTH_SCOPE)
    BigDecimal sumLimits(
            @Param("groupId") String groupId,
            @Param("viewerId") String viewerId,
            @Param("monthStart") LocalDate monthStart);

    @Query("select b " + MONTH_SCOPE + " and b.familyCategory = :category")
    Optional<FamilyBudget> findCategory(
            @Param("groupId") String groupId,
            @Param("viewerId") String viewerId,
            @Param("monthStart") LocalDate monthStart,
            @Param("category") FamilyCategory category);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select b " + MONTH_SCOPE
            + " and g.owner.id = :viewerId and b.familyCategory = :category")
    Optional<FamilyBudget> findCategoryForUpdate(
            @Param("groupId") String groupId,
            @Param("viewerId") String viewerId,
            @Param("monthStart") LocalDate monthStart,
            @Param("category") FamilyCategory category);
}
