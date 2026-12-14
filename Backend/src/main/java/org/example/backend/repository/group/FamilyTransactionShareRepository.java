package org.example.backend.repository.group;

import org.example.backend.entity.group.FamilyTransactionShare;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

public interface FamilyTransactionShareRepository extends JpaRepository<FamilyTransactionShare, String> {

    // The same scope drives history, pagination, member totals and budget alerts.
    String MONTH_SCOPE = """
            from (
                select s.id as shareId, payer.id as memberId,
                       coalesce(nullif(trim(u.full_name), ''), 'Thành viên') as displayName,
                       s.familyCategory as familyCategory, t.amount as amount,
                       t.transactionDate as spentAt, false as archived
             from FamilyTransactionShare s
             join s.transaction t
             join t.user u
             join s.group g
             join ExpenseGroupMember payer on payer.expenseGroup = g and payer.user = u
             where g.id = :groupId and payer.status = ACTIVE
              and g.isDeleted = false
              and g.groupType = org.example.backend.enums.ExpenseGroupType.FAMILY_FINANCE
              and exists (
                  select viewer.id from ExpenseGroupMember viewer
                  where viewer.expenseGroup = g and viewer.user.id = :viewerId
                    and viewer.status = ACTIVE
              )
              and t.isDeleted = false
              and t.type = org.example.backend.enums.TransactionType.EXPENSE
              and t.transactionDate >= :startAt and t.transactionDate < :endAt
            union all
                select a.id as shareId, a.departureId as memberId,
                       a.displayName as displayName, a.familyCategory as familyCategory,
                       a.amount as amount, a.spentAt as spentAt, true as archived
                from FamilyExpenseSnapshot a join a.group ag
                where ag.id = :groupId and ag.isDeleted = false
                  and ag.groupType = org.example.backend.enums.ExpenseGroupType.FAMILY_FINANCE
                  and exists (
                      select v.id from ExpenseGroupMember v
                      where v.expenseGroup = ag and v.user.id = :viewerId and v.status = ACTIVE
                  )
                  and a.spentAt >= :startAt and a.spentAt < :endAt
            ) x
            """;

    @Query(value = """
            select x.shareId as shareId, x.memberId as memberId, x.displayName as displayName,
                   x.familyCategory as familyCategory, x.amount as amount,
                   x.spentAt as transactionDate, x.archived as archived
            """ + MONTH_SCOPE + " order by x.spentAt desc, x.shareId desc",
            countQuery = "select count(*) " + MONTH_SCOPE)
    Page<FamilyExpenseRow> findHistory(
            @Param("groupId") String groupId,
            @Param("viewerId") String viewerId,
            @Param("startAt") LocalDateTime startAt,
            @Param("endAt") LocalDateTime endAt,
            Pageable pageable);

    @Query("select coalesce(sum(x.amount), 0) " + MONTH_SCOPE)
    BigDecimal sumExpenses(
            @Param("groupId") String groupId,
            @Param("viewerId") String viewerId,
            @Param("startAt") LocalDateTime startAt,
            @Param("endAt") LocalDateTime endAt);

    @Query("select x.familyCategory as familyCategory, sum(x.amount) as amount "
            + MONTH_SCOPE + " group by x.familyCategory")
    List<FamilyCategoryAmount> sumByCategory(
            @Param("groupId") String groupId,
            @Param("viewerId") String viewerId,
            @Param("startAt") LocalDateTime startAt,
            @Param("endAt") LocalDateTime endAt);

    @Query("select x.memberId as memberId, x.displayName as displayName, x.archived as archived, sum(x.amount) as amount "
            + MONTH_SCOPE + " group by x.memberId, x.displayName, x.archived")
    List<FamilyMemberAmount> sumByMember(
            @Param("groupId") String groupId,
            @Param("viewerId") String viewerId,
            @Param("startAt") LocalDateTime startAt,
            @Param("endAt") LocalDateTime endAt);

    @Query("""
            select s from FamilyTransactionShare s
            join s.transaction t join s.group g
            where t.id = :transactionId and t.user.id = :ownerId
              and t.isDeleted = false and g.isDeleted = false
              and g.groupType = org.example.backend.enums.ExpenseGroupType.FAMILY_FINANCE
              and t.type = org.example.backend.enums.TransactionType.EXPENSE
            """)
    Optional<FamilyTransactionShare> findOwnedShare(
            @Param("transactionId") String transactionId,
            @Param("ownerId") String ownerId);

    @Modifying(flushAutomatically = true)
    @Query("""
            delete from FamilyTransactionShare s
            where s.transaction.id = :transactionId
              and s.transaction.id in (
                  select t.id from Transaction t
                  where t.user.id = :ownerId and t.id = :transactionId
                    and t.isDeleted = false
              )
              and s.group.id in (
                  select g.id from ExpenseGroup g
                  where g.isDeleted = false
                    and g.groupType = org.example.backend.enums.ExpenseGroupType.FAMILY_FINANCE
              )
            """)
    int revokeOwned(@Param("transactionId") String transactionId,
                    @Param("ownerId") String ownerId);

    @org.springframework.data.jpa.repository.Lock(jakarta.persistence.LockModeType.PESSIMISTIC_WRITE)
    @Query("""
            select s from FamilyTransactionShare s join fetch s.transaction t
            where s.group.id = :groupId and s.group.isDeleted = false
              and s.group.groupType = org.example.backend.enums.ExpenseGroupType.FAMILY_FINANCE
              and t.user.id = :userId and t.isDeleted = false
              and t.type = org.example.backend.enums.TransactionType.EXPENSE
            order by t.id
            """)
    List<FamilyTransactionShare> lockForDeparture(@Param("groupId") String groupId,
                                                  @Param("userId") String userId);

    @Modifying(flushAutomatically = true)
    @Query("""
            delete from FamilyTransactionShare s
            where s.group.id = :groupId
              and s.group.id in (
                  select g.id from ExpenseGroup g
                  where g.id = :groupId and g.isDeleted = false
                    and g.groupType = org.example.backend.enums.ExpenseGroupType.FAMILY_FINANCE
              )
              and s.transaction.id in (
                  select t.id from Transaction t
                  where t.user.id = :userId and t.isDeleted = false
              )
            """)
    int revokeForMember(@Param("groupId") String groupId, @Param("userId") String userId);

    @Modifying(flushAutomatically = true)
    @Query("""
            delete from FamilyTransactionShare s
            where s.group.id in (
                select g.id from ExpenseGroup g
                where g.id = :groupId and g.owner.id = :ownerId and g.isDeleted = false
                  and g.groupType = org.example.backend.enums.ExpenseGroupType.FAMILY_FINANCE
            )
            """)
    int revokeForGroup(@Param("groupId") String groupId, @Param("ownerId") String ownerId);
}
