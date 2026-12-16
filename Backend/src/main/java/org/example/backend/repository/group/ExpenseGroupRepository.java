package org.example.backend.repository.group;

import jakarta.persistence.LockModeType;
import org.example.backend.entity.group.ExpenseGroup;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;

public interface ExpenseGroupRepository extends JpaRepository<ExpenseGroup, String> {

    Optional<ExpenseGroup> findByIdAndIsDeletedFalse(String id);

    Optional<ExpenseGroup> findByInviteTokenHashAndIsDeletedFalse(String tokenHash);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select g from ExpenseGroup g where g.id = :groupId and g.isDeleted = false")
    Optional<ExpenseGroup> findByIdForUpdate(@Param("groupId") String groupId);

    @Query("select g.id from ExpenseGroup g where g.inviteTokenHash = :tokenHash and g.isDeleted = false")
    Optional<String> findIdByInviteTokenHash(@Param("tokenHash") String tokenHash);
    long countByIsDeletedFalse();
}