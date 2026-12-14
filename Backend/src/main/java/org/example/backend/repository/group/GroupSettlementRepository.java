package org.example.backend.repository.group;

import org.example.backend.entity.group.GroupSettlement;
import org.example.backend.enums.GroupSettlementStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface GroupSettlementRepository extends JpaRepository<GroupSettlement, String> {

    Optional<GroupSettlement> findByGroup_IdAndFromMember_IdAndRequestId(
            String groupId, String fromMemberId, String requestId);

    Optional<GroupSettlement> findByIdAndGroup_Id(String id, String groupId);

    Page<GroupSettlement> findByGroup_IdOrderByCreatedAtDesc(String groupId, Pageable pageable);

    @Query("""
            select s.fromMember.id as memberId, sum(s.amount) as amount
            from GroupSettlement s
            where s.group.id = :groupId and s.status = :status
            group by s.fromMember.id
            """)
    List<GroupMemberAmount> sumSent(@Param("groupId") String groupId, @Param("status") GroupSettlementStatus status);

    @Query("""
            select s.toMember.id as memberId, sum(s.amount) as amount
            from GroupSettlement s
            where s.group.id = :groupId and s.status = :status
            group by s.toMember.id
            """)
    List<GroupMemberAmount> sumReceived(@Param("groupId") String groupId, @Param("status") GroupSettlementStatus status);

    @Query("""
            select count(s) > 0
            from GroupSettlement s
            where s.group.id = :groupId
              and s.status = :status
              and (s.fromMember.id = :memberId or s.toMember.id = :memberId)
            """)
    boolean existsForMemberWithStatus(
            @Param("groupId") String groupId,
            @Param("memberId") String memberId,
            @Param("status") GroupSettlementStatus status);
    @Query("""
            select max(coalesce(s.reviewedAt, s.createdAt))
            from GroupSettlement s
            where s.group.id = :groupId and s.status = :status
            """)
    java.time.Instant findLatestSettlementTime(
            @Param("groupId") String groupId,
            @Param("status") GroupSettlementStatus status);
    List<GroupSettlement> findByGroup_IdAndStatusOrderByCreatedAtAsc(String groupId, GroupSettlementStatus status);
}