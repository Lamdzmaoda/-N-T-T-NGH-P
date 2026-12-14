package org.example.backend.service.group;

import lombok.RequiredArgsConstructor;
import org.example.backend.entity.group.ExpenseGroupMember;
import org.example.backend.entity.group.FamilyExpenseSnapshot;
import org.example.backend.repository.group.FamilyExpenseSnapshotRepository;
import org.example.backend.repository.group.FamilyTransactionShareRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.HexFormat;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class FamilySnapshotService {
    private final FamilyExpenseSnapshotRepository snapshots;
    private final FamilyTransactionShareRepository shares;

    // The caller holds the group lock until the member status is committed.
    @Transactional(propagation = Propagation.MANDATORY)
    public void archive(ExpenseGroupMember member) {
        var group = member.getExpenseGroup();
        String userId = member.getUser().getId();
        String name = ExpenseGroupService.displayName(member.getUser());
        String departureId = UUID.randomUUID().toString();
        var rows = shares.lockForDeparture(group.getId(), userId).stream().map(share -> {
            var tx = share.getTransaction();
            return FamilyExpenseSnapshot.builder()
                    .group(group).departureId(departureId).displayName(name)
                    .fingerprint(fingerprint(group.getId(), tx.getId()))
                    .familyCategory(share.getFamilyCategory())
                    .amount(tx.getAmount()).spentAt(tx.getTransactionDate())
                    .build();
        }).toList();
        snapshots.saveAllAndFlush(rows);
        shares.revokeForMember(group.getId(), userId);
    }

    public boolean contains(String groupId, String transactionId) {
        return snapshots.existsByGroup_IdAndGroup_IsDeletedFalseAndFingerprint(
                groupId, fingerprint(groupId, transactionId));
    }

    @Transactional(propagation = Propagation.MANDATORY)
    public void purge(String groupId) {
        snapshots.deleteByGroup_IdAndGroup_IsDeletedFalse(groupId);
    }

    private String fingerprint(String groupId, String transactionId) {
        try {
            byte[] input = (groupId + ":" + transactionId).getBytes(StandardCharsets.UTF_8);
            return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(input));
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException(e);
        }
    }
}
