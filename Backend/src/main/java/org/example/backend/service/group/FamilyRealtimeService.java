package org.example.backend.service.group;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.example.backend.dto.request.group.FamilyBudgetChanged;
import org.example.backend.entity.group.ExpenseGroup;
import org.example.backend.enums.ExpenseGroupType;
import org.example.backend.repository.group.ExpenseGroupMemberRepository;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.event.TransactionalEventListener;

import java.util.List;

@Slf4j
@Service
@RequiredArgsConstructor
public class FamilyRealtimeService {
    private final ApplicationEventPublisher events;
    private final ExpenseGroupMemberRepository members;
    private final SimpMessagingTemplate messaging;

    public enum Change { DATA, MEMBERS, ACCESS_REMOVED }
    public record Signal(String groupId, Change change) {}
    public record Changed(String groupId, Change change, List<String> removed) {}

    public void dataChanged(String groupId) {
        events.publishEvent(new Changed(groupId, Change.DATA, List.of()));
    }

    public void membershipChanged(ExpenseGroup group, String removedUserId) {
        if (group.getGroupType() != ExpenseGroupType.FAMILY_FINANCE) return;
        events.publishEvent(new Changed(group.getId(), Change.MEMBERS,
                removedUserId == null ? List.of() : List.of(removedUserId)));
    }

    public void disband(String groupId) {
        events.publishEvent(new Changed(groupId, Change.ACCESS_REMOVED, activeUsers(groupId)));
    }

    // Budget changes and new shares already publish this event, even below 80%.
    @TransactionalEventListener
    @Transactional(propagation = Propagation.REQUIRES_NEW, readOnly = true)
    public void onBudgetChanged(FamilyBudgetChanged event) {
        broadcast(event.groupId(), Change.DATA);
    }

    @TransactionalEventListener
    @Transactional(propagation = Propagation.REQUIRES_NEW, readOnly = true)
    public void onChanged(Changed event) {
        for (String userId : event.removed()) {
            send(userId, new Signal(event.groupId(), Change.ACCESS_REMOVED));
        }
        if (event.change() != Change.ACCESS_REMOVED) {
            broadcast(event.groupId(), event.change());
        }
    }

    private List<String> activeUsers(String groupId) {
        return members.findActiveFamilyUserIds(groupId);
    }

    private void broadcast(String groupId, Change change) {
        var signal = new Signal(groupId, change);
        for (String userId : activeUsers(groupId)) send(userId, signal);
    }

    private void send(String userId, Signal signal) {
        try {
            messaging.convertAndSendToUser(userId, "/queue/family", signal);
        } catch (RuntimeException ex) {
            log.warn("Không gửi được cập nhật sổ gia đình {}", signal.groupId(), ex);
        }
    }
}

