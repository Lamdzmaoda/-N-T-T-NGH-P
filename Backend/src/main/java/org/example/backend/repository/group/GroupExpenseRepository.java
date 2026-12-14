package org.example.backend.repository.group;

import org.example.backend.entity.group.GroupExpense;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface GroupExpenseRepository extends JpaRepository<GroupExpense, String> {

    // Tra cứu cả bản ghi đã hủy để một requestId cũ không tạo lại khoản chi.
    Optional<GroupExpense> findByGroup_IdAndPayer_IdAndRequestId(
            String groupId, String payerId, String requestId);

    Optional<GroupExpense> findByIdAndGroup_Id(String id, String groupId);

    Page<GroupExpense> findByGroup_IdAndIsDeletedFalseOrderBySpentOnDescCreatedAtDesc(
            String groupId, Pageable pageable);

    @Query("""
            select e.payer.id as memberId, sum(e.amount) as amount
            from GroupExpense e
            where e.group.id = :groupId and e.isDeleted = false
            group by e.payer.id
            """)
    List<GroupMemberAmount> sumPaid(@Param("groupId") String groupId);

    @Query("""
            select s.member.id as memberId, sum(s.amount) as amount
            from GroupExpenseShare s
            where s.expense.group.id = :groupId and s.expense.isDeleted = false
            group by s.member.id
            """)
    List<GroupMemberAmount> sumShares(@Param("groupId") String groupId);

    Page<GroupExpense> findByGroup_IdOrderBySpentOnDescCreatedAtDesc(
            String groupId, Pageable pageable);
}