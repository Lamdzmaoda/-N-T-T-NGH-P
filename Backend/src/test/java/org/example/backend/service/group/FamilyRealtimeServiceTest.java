package org.example.backend.service.group;

import org.example.backend.dto.request.group.FamilyBudgetChanged;
import org.example.backend.entity.group.ExpenseGroup;
import org.example.backend.enums.ExpenseGroupType;
import org.example.backend.enums.FamilyCategory;
import org.example.backend.repository.group.ExpenseGroupMemberRepository;
import org.example.backend.service.group.FamilyRealtimeService.*;
import org.junit.jupiter.api.Test;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.messaging.simp.SimpMessagingTemplate;

import java.time.YearMonth;
import java.util.List;

import static org.mockito.Mockito.*;

class FamilyRealtimeServiceTest {
    private final ExpenseGroupMemberRepository members = mock(ExpenseGroupMemberRepository.class);
    private final SimpMessagingTemplate broker = mock(SimpMessagingTemplate.class);
    private final ApplicationEventPublisher events = mock(ApplicationEventPublisher.class);
    private final FamilyRealtimeService service = new FamilyRealtimeService(events, members, broker);

    @Test
    void sharedExpenseRefreshesEveryActiveMemberWithoutExposingAmounts() {
        when(members.findActiveFamilyUserIds("g")).thenReturn(List.of("a", "b"));
        service.onBudgetChanged(new FamilyBudgetChanged("g", YearMonth.of(2026, 12), FamilyCategory.FOOD));
        var signal = new Signal("g", Change.DATA);
        verify(broker).convertAndSendToUser("a", "/queue/family", signal);
        verify(broker).convertAndSendToUser("b", "/queue/family", signal);
        verifyNoMoreInteractions(broker);
    }

    @Test
    void removedMemberOnlyReceivesAccessChange() {
        when(members.findActiveFamilyUserIds("g")).thenReturn(List.of("a"));
        service.onChanged(new Changed("g", Change.MEMBERS, List.of("b")));
        verify(broker).convertAndSendToUser("b", "/queue/family", new Signal("g", Change.ACCESS_REMOVED));
        verify(broker).convertAndSendToUser("a", "/queue/family", new Signal("g", Change.MEMBERS));
        verifyNoMoreInteractions(broker);
    }

    @Test
    void disbandCapturesRecipientsBeforeSoftDelete() {
        when(members.findActiveFamilyUserIds("g")).thenReturn(List.of("a", "b"));
        service.disband("g");
        verify(events).publishEvent(new Changed("g", Change.ACCESS_REMOVED, List.of("a", "b")));
        verifyNoInteractions(broker);
    }

    @Test
    void splitGroupDoesNotPublishFamilyEvents() {
        service.membershipChanged(ExpenseGroup.builder().groupType(ExpenseGroupType.BILL_SPLIT).build(), "b");
        verifyNoInteractions(events, broker, members);
    }
}
