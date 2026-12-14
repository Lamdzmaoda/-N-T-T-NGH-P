package org.example.backend.service.group;

import lombok.RequiredArgsConstructor;
import org.example.backend.dto.request.group.FamilyBudgetChanged;
import org.example.backend.entity.group.ExpenseGroupMember.Status;
import org.example.backend.entity.group.FamilyBudgetAlert;
import org.example.backend.enums.ExpenseGroupType;
import org.example.backend.enums.NotificationType;
import org.example.backend.repository.group.*;
import org.example.backend.service.notification.NotificationPushService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.*;
import org.springframework.transaction.event.*;

import java.text.NumberFormat;
import java.time.format.DateTimeFormatter;
import java.util.Locale;

@Service
@RequiredArgsConstructor
public class FamilyBudgetAlertService {
    private final ExpenseGroupRepository groups;
    private final ExpenseGroupMemberRepository members;
    private final FamilyBudgetAlertRepository alerts;
    private final FamilyBudgetService budgets;
    private final NotificationPushService push;

    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    @Transactional(propagation = Propagation.REQUIRES_NEW, isolation = Isolation.READ_COMMITTED)
    public void evaluate(FamilyBudgetChanged event) {
        var group = groups.findByIdForUpdate(event.groupId()).orElse(null);
        if (group == null || group.getGroupType() != ExpenseGroupType.FAMILY_FINANCE) return;
        var row = budgets.buildRows(group.getId(), group.getOwner().getId(), event.month())
                .stream().filter(r -> r.getFamilyCategory() == event.category())
                .findFirst().orElseThrow();
        int level = switch (row.getStatus()) {
            case WARNING -> 1;
            case REACHED -> 2;
            case EXCEEDED -> 3;
            default -> 0;
        };
        if (level == 0) return;

        var start = event.month().atDay(1);
        var alert = alerts.findByGroup_IdAndGroup_IsDeletedFalseAndMonthStartAndFamilyCategory(
                        group.getId(), start, event.category())
                .orElseGet(() -> new FamilyBudgetAlert(group, start, event.category()));
        if (!alert.advance(level)) return;
        alerts.save(alert);

        String category = switch (event.category()) {
            case FOOD -> "Ăn uống";
            case HOUSING -> "Nhà ở";
            case TRANSPORT -> "Đi lại";
            case UTILITIES -> "Điện, nước và tiện ích";
        };
        var money = NumberFormat.getNumberInstance(Locale.forLanguageTag("vi-VN"));
        money.setMaximumFractionDigits(4);
        String title = switch (level) {
            case 1 -> "Ngân sách gia đình đã dùng từ 80%";
            case 2 -> "Gia đình đã dùng hết ngân sách";
            default -> "Gia đình đã vượt ngân sách";
        };
        String message = group.getName() + " · " + category + " · "
                + event.month().format(DateTimeFormatter.ofPattern("MM/yyyy"))
                + " — Đã chi " + money.format(row.getSpent()) + " ₫ trên "
                + money.format(row.getAmount()) + " ₫."
                + (level == 3 ? " Vượt " + money.format(row.getSpent().subtract(row.getAmount())) + " ₫." : "");
        var type = level == 3 ? NotificationType.BUDGET_EXCEEDED : NotificationType.BUDGET_WARNING;
        for (var member : members.findByExpenseGroup_IdAndStatusOrderByIdAsc(group.getId(), Status.ACTIVE)) {
            push.notifyAfterCommit(member.getUser(), title, message, type, "/groups");
        }
    }
}