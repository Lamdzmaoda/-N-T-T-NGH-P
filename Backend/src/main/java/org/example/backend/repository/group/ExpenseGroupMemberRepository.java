package org.example.backend.repository.group;

import jakarta.persistence.LockModeType;
import org.example.backend.entity.group.ExpenseGroupMember;
import org.example.backend.entity.group.ExpenseGroupMember.Status;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface ExpenseGroupMemberRepository extends JpaRepository<ExpenseGroupMember, String> {

    @Query("""
            select m.user.id from ExpenseGroupMember m join m.expenseGroup g
            where g.id = :groupId and g.isDeleted = false
              and g.groupType = org.example.backend.enums.ExpenseGroupType.FAMILY_FINANCE
              and m.status = ACTIVE
            """)
    List<String> findActiveFamilyUserIds(@Param("groupId") String groupId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    Optional<ExpenseGroupMember> findByExpenseGroup_IdAndUser_Id(String groupId, String userId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    Optional<ExpenseGroupMember> findByIdAndExpenseGroup_Id(String requestId, String groupId);

    boolean existsByExpenseGroup_IdAndUser_IdAndStatus(String groupId, String userId, Status status);

    @EntityGraph(attributePaths = {"expenseGroup", "expenseGroup.owner"})
    Page<ExpenseGroupMember> findByUser_IdAndStatusAndExpenseGroup_IsDeletedFalseOrderByCreatedAtDesc(
            String userId, Status status, Pageable pageable);

    @EntityGraph(attributePaths = {"user"})
    Page<ExpenseGroupMember> findByExpenseGroup_IdAndStatusOrderByCreatedAtAsc(
            String groupId, Status status, Pageable pageable);

    Optional<ExpenseGroupMember> findByExpenseGroup_IdAndUser_IdAndStatus(String groupId, String userId, Status status);

    @EntityGraph(attributePaths = {"user"})
    List<ExpenseGroupMember> findByExpenseGroup_IdAndStatusOrderByIdAsc(String groupId, Status status);

    @EntityGraph(attributePaths = {"user"})
    Optional<ExpenseGroupMember> findByExpenseGroup_IdAndUser_IdAndExpenseGroup_IsDeletedFalse(
            String groupId, String userId);

    @EntityGraph(attributePaths = {"expenseGroup", "expenseGroup.owner"})
    List<ExpenseGroupMember> findByUser_IdAndStatusAndExpenseGroup_IsDeletedFalseOrderByCreatedAtDesc(
            String userId, Status status);
}