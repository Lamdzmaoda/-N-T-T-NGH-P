package org.example.backend.service.group;

import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import org.example.backend.dto.request.group.FamilyBudgetChanged;
import org.example.backend.dto.request.group.FamilyBudgetRequest;
import org.example.backend.dto.response.group.FamilyBudgetResponse;
import org.example.backend.entity.group.ExpenseGroup;
import org.example.backend.entity.group.FamilyBudget;
import org.example.backend.enums.FamilyBudgetStatus;
import org.example.backend.enums.FamilyCategory;
import org.example.backend.exception.AppException;
import org.example.backend.exception.ErrorCode;
import org.example.backend.repository.group.FamilyBudgetRepository;
import org.example.backend.repository.group.FamilyTransactionShareRepository;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.YearMonth;
import java.util.Arrays;
import java.util.EnumMap;
import java.util.List;
import java.util.Objects;

@Service
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
@Transactional(readOnly = true)
public class FamilyBudgetService {
    FamilyGroupAccessService access;
    FamilyBudgetRepository budgetRepository;
    FamilyTransactionShareRepository shareRepository;
    FamilyRealtimeService realtime;
    ApplicationEventPublisher events;

    public List<FamilyBudgetResponse> list(String groupId, String month) {
        String userId = access.currentUserId();
        access.requireFamily(groupId, userId, false);
        return buildRows(groupId, userId, access.parseMonth(month));
    }

    List<FamilyBudgetResponse> buildRows(String groupId, String userId, YearMonth month) {
        var start = month.atDay(1);
        var limits = new EnumMap<FamilyCategory, FamilyBudget>(FamilyCategory.class);
        var totals = new EnumMap<FamilyCategory, BigDecimal>(FamilyCategory.class);

        budgetRepository.findMonth(groupId, userId, start)
                .forEach(b -> limits.put(b.getFamilyCategory(), b));
        shareRepository.sumByCategory(groupId, userId, start.atStartOfDay(),
                        start.plusMonths(1).atStartOfDay())
                .forEach(row -> totals.put(row.getFamilyCategory(), row.getAmount()));

        return Arrays.stream(FamilyCategory.values())
                .map(category -> toResponse(month, category, limits.get(category),
                        totals.getOrDefault(category, BigDecimal.ZERO)))
                .toList();
    }

    @Transactional(isolation = Isolation.READ_COMMITTED)
    public FamilyBudgetResponse put(String groupId, String month, String category,
                                    FamilyBudgetRequest request) {
        String userId = access.currentUserId();
        ExpenseGroup group = access.lockForOwner(groupId, userId);
        YearMonth period = access.parseMonth(month);
        FamilyCategory key = access.parseCategory(category);
        var start = period.atDay(1);
        FamilyBudget budget = budgetRepository.findCategoryForUpdate(groupId, userId, start, key)
                .orElseGet(() -> FamilyBudget.builder()
                        .group(group).monthStart(start).familyCategory(key).build());

        if (!Objects.equals(request.getBudgetId(), budget.getId())
                || !Objects.equals(request.getVersion(), budget.getVersion())) {
            throw new AppException(ErrorCode.FAMILY_LIMIT_STALE);
        }
        budget.setAmount(request.getAmount());
        FamilyBudget saved = budgetRepository.saveAndFlush(budget);
        BigDecimal spent = shareRepository.sumByCategory(groupId, userId,
                        start.atStartOfDay(), start.plusMonths(1).atStartOfDay())
                .stream().filter(row -> row.getFamilyCategory() == key)
                .map(row -> row.getAmount()).findFirst().orElse(BigDecimal.ZERO);
        events.publishEvent(new FamilyBudgetChanged(groupId, period, key));
        return toResponse(period, key, saved, spent);
    }

    @Transactional(isolation = Isolation.READ_COMMITTED)
    public void remove(String groupId, String month, String category, String budgetId, long version) {
        String userId = access.currentUserId();
        access.lockForOwner(groupId, userId);
        FamilyBudget budget = budgetRepository.findCategoryForUpdate(groupId, userId,
                        access.parseMonth(month).atDay(1), access.parseCategory(category))
                .orElseThrow(() -> new AppException(ErrorCode.FAMILY_LIMIT_NOT_FOUND));
        if (!Objects.equals(budget.getId(), budgetId) || !Objects.equals(budget.getVersion(), version)) {
            throw new AppException(ErrorCode.FAMILY_LIMIT_STALE);
        }
        budgetRepository.delete(budget);
        realtime.dataChanged(groupId);
    }

    private FamilyBudgetResponse toResponse(YearMonth month, FamilyCategory category,
                                            FamilyBudget budget, BigDecimal spent) {
        BigDecimal limit = budget == null ? null : budget.getAmount();
        FamilyBudgetStatus status = FamilyBudgetStatus.UNSET;
        if (limit != null) {
            int cmp = spent.compareTo(limit);
            if (cmp > 0) status = FamilyBudgetStatus.EXCEEDED;
            else if (cmp == 0) status = FamilyBudgetStatus.REACHED;
            else if (spent.compareTo(limit.multiply(new BigDecimal("0.80"))) >= 0) {
                status = FamilyBudgetStatus.WARNING;
            } else status = FamilyBudgetStatus.NORMAL;
        }
        return FamilyBudgetResponse.builder()
                .familyCategory(category)
                .month(month.toString())
                .amount(limit)
                .budgetId(budget == null ? null : budget.getId())
                .version(budget == null ? null : budget.getVersion())
                .spent(spent)
                .remaining(limit == null ? null : limit.subtract(spent))
                .status(status)
                .build();
    }
}