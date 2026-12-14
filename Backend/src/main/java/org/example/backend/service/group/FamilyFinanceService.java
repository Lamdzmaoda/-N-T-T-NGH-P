package org.example.backend.service.group;

import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import org.example.backend.dto.request.group.FamilyBudgetChanged;
import org.example.backend.dto.request.group.FamilyShareRequest;
import org.example.backend.dto.response.group.*;
import org.example.backend.entity.Transaction;
import org.example.backend.entity.group.ExpenseGroup;
import org.example.backend.entity.group.ExpenseGroupMember.Status;
import org.example.backend.entity.group.FamilyTransactionShare;
import org.example.backend.enums.FamilyBudgetStatus;
import org.example.backend.enums.FamilyCategory;
import org.example.backend.enums.TransactionType;
import org.example.backend.exception.AppException;
import org.example.backend.exception.ErrorCode;
import org.example.backend.repository.group.ExpenseGroupMemberRepository;
import org.example.backend.repository.group.FamilyTransactionShareRepository;
import org.example.backend.repository.transaction.TransactionRepository;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.YearMonth;
import java.util.HashMap;
import java.util.Objects;
import java.util.Optional;

@Service
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
@Transactional(readOnly = true)
public class FamilyFinanceService {
    FamilyGroupAccessService access;
    FamilySnapshotService snapshots;
    FamilyBudgetService budgetService;
    TransactionRepository transactionRepository;
    FamilyTransactionShareRepository shareRepository;
    ExpenseGroupMemberRepository memberRepository;
    FamilyRealtimeService realtime;
    ApplicationEventPublisher events;

    public FamilyShareResponse getShare(String groupId, String transactionId) {
        String userId = access.currentUserId();
        access.requireFamily(groupId, userId, false);
        requireOwnedExpense(transactionId, userId, false);
        if (snapshots.contains(groupId, transactionId)) {
            return FamilyShareResponse.builder().shared(false).archived(true).build();
        }
        return findShare(groupId, transactionId, userId)
                .map(this::toShareResponse)
                .orElseGet(() -> FamilyShareResponse.builder().shared(false).build());
    }

    @Transactional(isolation = Isolation.READ_COMMITTED)
    public FamilyShareResponse share(String groupId, String transactionId,
                                     FamilyShareRequest request) {
        String userId = access.currentUserId();
        ExpenseGroup group = access.requireFamily(groupId, userId, true);
        FamilyCategory category = access.parseCategory(request.getFamilyCategory());
        Transaction expense = requireOwnedExpense(transactionId, userId, true);
        if (snapshots.contains(groupId, transactionId)) {
            throw new AppException(ErrorCode.FAMILY_SHARE_CONFLICT);
        }
        FamilyTransactionShare share = findShare(groupId, transactionId, userId)
                .orElseGet(() -> FamilyTransactionShare.builder()
                        .group(group).transaction(expense).build());
        share.setFamilyCategory(category);
        var saved = shareRepository.saveAndFlush(share);
        events.publishEvent(new FamilyBudgetChanged(groupId,
                YearMonth.from(expense.getTransactionDate()), category));
        return toShareResponse(saved);
    }

    @Transactional(isolation = Isolation.READ_COMMITTED)
    public void revoke(String groupId, String transactionId) {
        String userId = access.currentUserId();
        access.requireFamily(groupId, userId, true);
        requireOwnedExpense(transactionId, userId, true);
        if (findShare(groupId, transactionId, userId).isPresent()) {
            shareRepository.revokeOwned(transactionId, userId);
            realtime.dataChanged(groupId);
        }
    }

    public ExpenseGroupPageResponse<FamilyExpenseResponse> history(
            String groupId, String month, Pageable pageable) {
        String userId = access.currentUserId();
        access.requireFamily(groupId, userId, false);
        YearMonth period = access.parseMonth(month);
        var page = PageRequest.of(pageable.getPageNumber(), Math.min(pageable.getPageSize(), 50));
        var result = shareRepository.findHistory(groupId, userId,
                period.atDay(1).atStartOfDay(), period.plusMonths(1).atDay(1).atStartOfDay(), page);
        return ExpenseGroupPageResponse.from(result.map(row -> FamilyExpenseResponse.builder()
                .archived(row.getArchived())
                .shareId(row.getShareId())
                .memberId(row.getMemberId())
                .displayName(row.getDisplayName())
                .familyCategory(row.getFamilyCategory())
                .amount(row.getAmount())
                .spentOn(row.getTransactionDate().toLocalDate())
                .build()));
    }

    public FamilySummaryResponse summary(String groupId, String month) {
        String userId = access.currentUserId();
        ExpenseGroup group = access.requireFamily(groupId, userId, false);
        YearMonth period = access.parseMonth(month);
        var categories = budgetService.buildRows(groupId, userId, period);
        BigDecimal spent = categories.stream().map(FamilyBudgetResponse::getSpent)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal budget = categories.stream().map(FamilyBudgetResponse::getAmount)
                .filter(Objects::nonNull).reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal unbudgeted = categories.stream()
                .filter(row -> row.getStatus() == FamilyBudgetStatus.UNSET)
                .map(FamilyBudgetResponse::getSpent)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        var totals = new HashMap<String, BigDecimal>();
        var members = new java.util.ArrayList<FamilyMemberTotalResponse>();
        shareRepository.sumByMember(groupId, userId, period.atDay(1).atStartOfDay(),
                        period.plusMonths(1).atDay(1).atStartOfDay())
                .forEach(row -> {
                    if (row.getArchived()) {
                        members.add(FamilyMemberTotalResponse.builder().archived(true)
                                .memberId(row.getMemberId()).displayName(row.getDisplayName())
                                .spent(row.getAmount()).build());
                    } else {
                        totals.put(row.getMemberId(), row.getAmount());
                    }
                });

        members.addAll(0, memberRepository.findByExpenseGroup_IdAndStatusOrderByIdAsc(groupId, Status.ACTIVE)
                .stream().map(m -> FamilyMemberTotalResponse.builder()
                        .memberId(m.getId())
                        .displayName(ExpenseGroupService.displayName(m.getUser()))
                        .spent(totals.getOrDefault(m.getId(), BigDecimal.ZERO))
                        .build()).toList());

        return FamilySummaryResponse.builder()
                .month(period.toString())
                .canManageBudget(group.getOwner().getId().equals(userId))
                .totalSpent(spent)
                .totalBudget(budget)
                .remaining(budget.signum() == 0 ? null : budget.subtract(spent))
                .unbudgetedSpent(unbudgeted)
                .categories(categories)
                .members(members)
                .build();
    }

    private Transaction requireOwnedExpense(String transactionId, String userId, boolean forUpdate) {
        Transaction expense = (forUpdate
                ? transactionRepository.findLockedByIdAndUserIdAndIsDeletedFalse(transactionId, userId)
                : transactionRepository.findByIdAndUserIdAndIsDeletedFalse(transactionId, userId))
                .orElseThrow(() -> new AppException(ErrorCode.TRANSACTION_NOT_FOUND));
        if (expense.getType() != TransactionType.EXPENSE) {
            throw new AppException(ErrorCode.FAMILY_EXPENSE_REQUIRED);
        }
        return expense;
    }

    private Optional<FamilyTransactionShare> findShare(String groupId, String transactionId, String userId) {
        var share = shareRepository.findOwnedShare(transactionId, userId);
        if (share.isPresent() && !groupId.equals(share.get().getGroup().getId())) {
            throw new AppException(ErrorCode.FAMILY_SHARE_CONFLICT);
        }
        return share;
    }

    private FamilyShareResponse toShareResponse(FamilyTransactionShare share) {
        return FamilyShareResponse.builder()
                .shared(true)
                .shareId(share.getId())
                .familyCategory(share.getFamilyCategory())
                .sharedAt(share.getSharedAt())
                .build();
    }
}
