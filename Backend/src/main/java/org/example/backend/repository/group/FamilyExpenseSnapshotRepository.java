package org.example.backend.repository.group;

import org.example.backend.entity.group.FamilyExpenseSnapshot;
import org.springframework.data.jpa.repository.JpaRepository;

public interface FamilyExpenseSnapshotRepository extends JpaRepository<FamilyExpenseSnapshot, String> {
    boolean existsByGroup_IdAndGroup_IsDeletedFalseAndFingerprint(String groupId, String fingerprint);
    void deleteByGroup_IdAndGroup_IsDeletedFalse(String groupId);
}
