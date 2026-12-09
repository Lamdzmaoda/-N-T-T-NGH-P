package org.example.backend.service.group;

import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import org.example.backend.dto.request.group.GroupExpenseRequest;
import org.example.backend.dto.request.group.GroupExpenseShareRequest;
import org.example.backend.dto.request.group.GroupSettlementRequest;
import org.example.backend.dto.request.group.GroupSettlementReviewRequest;
import org.example.backend.dto.response.group.*;
import org.example.backend.entity.Transaction;
import org.example.backend.entity.User.User;
import org.example.backend.entity.Wallet;
import org.example.backend.entity.group.*;
import org.example.backend.entity.group.ExpenseGroupMember.Status;
import org.example.backend.enums.GroupSettlementStatus;
import org.example.backend.enums.GroupSplitMode;
import org.example.backend.enums.TransactionType;
import org.example.backend.enums.WalletType;
import org.example.backend.exception.AppException;
import org.example.backend.exception.ErrorCode;
import org.example.backend.repository.group.*;
import org.example.backend.repository.transaction.TransactionRepository;
import org.example.backend.repository.wallet.WalletRepository;
import org.example.backend.service.auth.AuthenticationService;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.time.LocalDateTime;
import java.util.*;

@Service
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
@Transactional(readOnly = true)
public class ExpenseGroupLedgerService {

    ExpenseGroupRepository groupRepository;
    ExpenseGroupMemberRepository memberRepository;
    GroupExpenseRepository expenseRepository;
    GroupSettlementRepository settlementRepository;
    WalletRepository walletRepository;
    TransactionRepository transactionRepository;
    AuthenticationService authenticationService;

    @Transactional
    public GroupExpenseResponse createExpense(String groupId, GroupExpenseRequest request) {
        User currentUser = authenticationService.getUserByContext();
        ExpenseGroup group = lockGroup(groupId);
        ExpenseGroupMember payer = requireActiveMember(groupId, currentUser.getId());

        String reqId = request.getRequestId().toString();
        BigDecimal totalAmount = requirePositiveWholeAmount(request.getAmount());
        String trimmedName = request.getName().strip();

        List<ExpenseGroupMember> activeMembers = memberRepository
                .findByExpenseGroup_IdAndStatusOrderByIdAsc(groupId, Status.ACTIVE);
        Map<String, ExpenseGroupMember> activeById = new HashMap<>();
        for (ExpenseGroupMember m : activeMembers) {
            activeById.put(m.getId(), m);
        }

        Map<String, BigDecimal> computedShares = computeShares(totalAmount, request.getSplitMode(), request.getShares(), activeById);

        Optional<GroupExpense> existingOpt = expenseRepository.findByGroup_IdAndPayer_IdAndRequestId(groupId, payer.getId(), reqId);
        if (existingOpt.isPresent()) {
            GroupExpense existing = existingOpt.get();
            if (existing.isDeleted()) {
                throw new AppException(ErrorCode.GROUP_EXPENSE_VOIDED);
            }
            if (matchesExpense(existing, trimmedName, request.getSpentOn(), totalAmount, request.getSplitMode(), computedShares)) {
                return expenseView(existing);
            }
            throw new AppException(ErrorCode.GROUP_REQUEST_ID_REUSED);
        }

        GroupExpense expense = GroupExpense.builder()
                .group(group)
                .payer(payer)
                .requestId(reqId)
                .name(trimmedName)
                .spentOn(request.getSpentOn())
                .amount(totalAmount)
                .splitMode(request.getSplitMode())
                .isDeleted(false)
                .build();

        for (Map.Entry<String, BigDecimal> entry : computedShares.entrySet()) {
            expense.getShares().add(GroupExpenseShare.builder()
                    .expense(expense)
                    .member(activeById.get(entry.getKey()))
                    .amount(entry.getValue())
                    .build());
        }

        return expenseView(expenseRepository.save(expense));
    }

    public ExpenseGroupPageResponse<GroupExpenseResponse> listExpenses(String groupId, Pageable pageable) {
        String userId = authenticationService.getUserByContext().getId();
        requireActiveGroupAndMember(groupId, userId);
        return ExpenseGroupPageResponse.from(
                expenseRepository.findByGroup_IdAndIsDeletedFalseOrderBySpentOnDescCreatedAtDesc(groupId, pageable)
                        .map(this::expenseView)
        );
    }

    @Transactional
    public void voidExpense(String groupId, String expenseId) {
        String userId = authenticationService.getUserByContext().getId();
        ExpenseGroup group = lockGroup(groupId);
        ExpenseGroupMember actor = requireActiveMember(groupId, userId);

        GroupExpense expense = expenseRepository.findByIdAndGroup_Id(expenseId, groupId)
                .orElseThrow(() -> new AppException(ErrorCode.GROUP_EXPENSE_NOT_FOUND));

        boolean isOwner = group.getOwner().getId().equals(userId);
        boolean isPayer = expense.getPayer().getId().equals(actor.getId());
        if (!isOwner && !isPayer) {
            throw new AppException(ErrorCode.GROUP_LEDGER_FORBIDDEN);
        }

        expense.setDeleted(true);
    }

    public GroupBalancesResponse getBalances(String groupId) {
        String userId = authenticationService.getUserByContext().getId();
        ExpenseGroup group = requireActiveGroupAndMember(groupId, userId);

        List<ExpenseGroupMember> members = memberRepository.findByExpenseGroup_IdAndStatusOrderByIdAsc(groupId, Status.ACTIVE);
        Map<String, BigDecimal> nets = computeNetBalances(groupId, members, false);

        List<GroupBalanceResponse> balances = new ArrayList<>();
        for (ExpenseGroupMember m : members) {
            balances.add(GroupBalanceResponse.builder()
                    .memberId(m.getId())
                    .displayName(ExpenseGroupService.displayName(m.getUser()))
                    .netAmount(nets.getOrDefault(m.getId(), BigDecimal.ZERO))
                    .build());
        }

        return GroupBalancesResponse.builder()
                .balances(balances)
                .suggestions(buildSuggestions(group, members, nets))
                .build();
    }

    @Transactional
    public GroupSettlementResponse createSettlement(String groupId, GroupSettlementRequest request) {
        User currentUser = authenticationService.getUserByContext();
        ExpenseGroup group = lockGroup(groupId);
        ExpenseGroupMember fromMember = requireActiveMember(groupId, currentUser.getId());

        String reqId = request.getRequestId().toString();
        BigDecimal amount = requirePositiveWholeAmount(request.getAmount());

        ExpenseGroupMember toMember = memberRepository.findByIdAndExpenseGroup_Id(request.getToMemberId(), groupId)
                .filter(m -> m.getStatus() == Status.ACTIVE)
                .orElseThrow(() -> new AppException(ErrorCode.GROUP_MEMBER_INVALID));

        if (fromMember.getId().equals(toMember.getId())) {
            throw new AppException(ErrorCode.GROUP_MEMBER_INVALID);
        }

        String fromWalletId = trimToNull(request.getFromWalletId());
        if (fromWalletId != null) {
            validateUsableWallet(fromWalletId, currentUser.getId());
        }

        Optional<GroupSettlement> existingOpt = settlementRepository
                .findByGroup_IdAndFromMember_IdAndRequestId(groupId, fromMember.getId(), reqId);
        if (existingOpt.isPresent()) {
            GroupSettlement existing = existingOpt.get();
            if (existing.getToMember().getId().equals(toMember.getId())
                    && existing.getAmount().compareTo(amount) == 0
                    && Objects.equals(existing.getFromWalletId(), fromWalletId)) {
                return settlementView(group, existing);
            }
            throw new AppException(ErrorCode.GROUP_REQUEST_ID_REUSED);
        }

        List<ExpenseGroupMember> activeMembers = memberRepository.findByExpenseGroup_IdAndStatusOrderByIdAsc(groupId, Status.ACTIVE);
        Map<String, BigDecimal> effectiveNets = computeNetBalances(groupId, activeMembers, true);

        BigDecimal fromNet = effectiveNets.getOrDefault(fromMember.getId(), BigDecimal.ZERO);
        BigDecimal toNet = effectiveNets.getOrDefault(toMember.getId(), BigDecimal.ZERO);
        if (fromNet.compareTo(BigDecimal.ZERO) >= 0 || toNet.compareTo(BigDecimal.ZERO) <= 0) {
            throw new AppException(ErrorCode.GROUP_SETTLEMENT_EXCEEDS_BALANCE);
        }

        BigDecimal maxAllowed = fromNet.abs().min(toNet);
        if (amount.compareTo(maxAllowed) > 0) {
            throw new AppException(ErrorCode.GROUP_SETTLEMENT_EXCEEDS_BALANCE);
        }

        GroupSettlement saved = settlementRepository.save(GroupSettlement.builder()
                .group(group)
                .fromMember(fromMember)
                .toMember(toMember)
                .requestId(reqId)
                .amount(amount)
                .fromWalletId(fromWalletId)
                .status(GroupSettlementStatus.PENDING)
                .build());

        return settlementView(group, saved);
    }

    public ExpenseGroupPageResponse<GroupSettlementResponse> listSettlements(String groupId, Pageable pageable) {
        String userId = authenticationService.getUserByContext().getId();
        ExpenseGroup group = requireActiveGroupAndMember(groupId, userId);
        return ExpenseGroupPageResponse.from(
                settlementRepository.findByGroup_IdOrderByCreatedAtDesc(groupId, pageable)
                        .map(s -> settlementView(group, s))
        );
    }

    @Transactional
    public GroupSettlementResponse reviewSettlement(String groupId, String settlementId, GroupSettlementReviewRequest request) {
        String userId = authenticationService.getUserByContext().getId();
        ExpenseGroup group = lockGroup(groupId);
        ExpenseGroupMember actor = requireActiveMember(groupId, userId);

        GroupSettlement settlement = settlementRepository.findByIdAndGroup_Id(settlementId, groupId)
                .orElseThrow(() -> new AppException(ErrorCode.GROUP_SETTLEMENT_NOT_FOUND));

        GroupSettlementStatus decision = request.getStatus();
        if (decision == GroupSettlementStatus.PENDING) {
            throw new AppException(ErrorCode.GROUP_SETTLEMENT_INVALID_DECISION);
        }

        if (decision == GroupSettlementStatus.CANCELLED) {
            if (!settlement.getFromMember().getId().equals(actor.getId())) {
                throw new AppException(ErrorCode.GROUP_LEDGER_FORBIDDEN);
            }
        } else {
            if (!settlement.getToMember().getId().equals(actor.getId())) {
                throw new AppException(ErrorCode.GROUP_LEDGER_FORBIDDEN);
            }
        }

        if (settlement.getStatus() == decision) {
            return settlementView(group, settlement);
        }
        if (settlement.getStatus() != GroupSettlementStatus.PENDING) {
            throw new AppException(ErrorCode.GROUP_SETTLEMENT_REVIEWED);
        }

        if (decision == GroupSettlementStatus.CONFIRMED) {
            List<ExpenseGroupMember> activeMembers = memberRepository.findByExpenseGroup_IdAndStatusOrderByIdAsc(groupId, Status.ACTIVE);
            Map<String, BigDecimal> confirmedNets = computeNetBalances(groupId, activeMembers, false);

            BigDecimal fromNet = confirmedNets.getOrDefault(settlement.getFromMember().getId(), BigDecimal.ZERO);
            BigDecimal toNet = confirmedNets.getOrDefault(settlement.getToMember().getId(), BigDecimal.ZERO);
            if (fromNet.compareTo(BigDecimal.ZERO) >= 0 || toNet.compareTo(BigDecimal.ZERO) <= 0
                    || settlement.getAmount().compareTo(fromNet.abs().min(toNet)) > 0) {
                throw new AppException(ErrorCode.GROUP_SETTLEMENT_EXCEEDS_BALANCE);
            }

            String toWalletId = trimToNull(request.getToWalletId());
            settlement.setToWalletId(toWalletId);
            applyWalletSyncOnConfirm(group, settlement);
        }

        settlement.setStatus(decision);
        settlement.setReviewedAt(Instant.now());
        return settlementView(group, settlement);
    }

    public boolean hasOpenBalanceOrPendingSettlement(String groupId, String memberId) {
        List<ExpenseGroupMember> activeMembers = memberRepository.findByExpenseGroup_IdAndStatusOrderByIdAsc(groupId, Status.ACTIVE);
        Map<String, BigDecimal> nets = computeNetBalances(groupId, activeMembers, false);
        if (nets.getOrDefault(memberId, BigDecimal.ZERO).compareTo(BigDecimal.ZERO) != 0) {
            return true;
        }
        return settlementRepository.existsForMemberWithStatus(groupId, memberId, GroupSettlementStatus.PENDING);
    }

    private void applyWalletSyncOnConfirm(ExpenseGroup group, GroupSettlement settlement) {
        BigDecimal amount = settlement.getAmount();
        String fromName = ExpenseGroupService.displayName(settlement.getFromMember().getUser());
        String toName = ExpenseGroupService.displayName(settlement.getToMember().getUser());

        if (settlement.getFromWalletId() != null) {
            User fromUser = settlement.getFromMember().getUser();
            Wallet fromWallet = validateUsableWallet(settlement.getFromWalletId(), fromUser.getId());
            fromWallet.debit(amount);
            walletRepository.save(fromWallet);
            transactionRepository.save(Transaction.builder()
                    .user(fromUser)
                    .wallet(fromWallet)
                    .amount(amount)
                    .type(TransactionType.TRANSFER)
                    .transactionDate(LocalDateTime.now())
                    .note("Hoàn trả nhóm [" + group.getName() + "] cho " + toName)
                    .balanceAfter(fromWallet.getBalance())
                    .build());
        }

        if (settlement.getToWalletId() != null) {
            User toUser = settlement.getToMember().getUser();
            Wallet toWallet = validateUsableWallet(settlement.getToWalletId(), toUser.getId());
            toWallet.credit(amount);
            walletRepository.save(toWallet);
            transactionRepository.save(Transaction.builder()
                    .user(toUser)
                    .wallet(toWallet)
                    .amount(amount)
                    .type(TransactionType.TRANSFER)
                    .transactionDate(LocalDateTime.now())
                    .note("Nhận hoàn trả nhóm [" + group.getName() + "] từ " + fromName)
                    .balanceAfter(toWallet.getBalance())
                    .build());
        }
    }

    private Wallet validateUsableWallet(String walletId, String userId) {
        Wallet wallet = walletRepository.findByIdAndUserIdAndIsActiveTrue(walletId, userId)
                .orElseThrow(() -> new AppException(ErrorCode.WALLET_NOT_FOUND));
        if (wallet.getType() == WalletType.CREDIT || wallet.getType() == WalletType.SAVING) {
            throw new AppException(ErrorCode.GROUP_WALLET_INVALID);
        }
        return wallet;
    }

    private Map<String, BigDecimal> computeShares(
            BigDecimal totalAmount,
            GroupSplitMode mode,
            List<GroupExpenseShareRequest> rawShares,
            Map<String, ExpenseGroupMember> activeById) {
        Set<String> seen = new LinkedHashSet<>();
        for (GroupExpenseShareRequest s : rawShares) {
            if (!activeById.containsKey(s.getMemberId())) {
                throw new AppException(ErrorCode.GROUP_MEMBER_INVALID);
            }
            if (!seen.add(s.getMemberId())) {
                throw new AppException(ErrorCode.GROUP_SPLIT_INVALID);
            }
        }

        Map<String, BigDecimal> result = new LinkedHashMap<>();
        if (mode == GroupSplitMode.EQUAL) {
            List<String> sortedIds = new ArrayList<>(seen);
            Collections.sort(sortedIds);
            int count = sortedIds.size();
            BigDecimal[] divRem = totalAmount.divideAndRemainder(BigDecimal.valueOf(count));
            BigDecimal base = divRem[0];
            int remainder = divRem[1].intValue();

            for (int i = 0; i < count; i++) {
                BigDecimal share = i < remainder ? base.add(BigDecimal.ONE) : base;
                result.put(sortedIds.get(i), share);
            }
            return result;
        }

        BigDecimal sum = BigDecimal.ZERO;
        for (GroupExpenseShareRequest s : rawShares) {
            if (s.getAmount() == null || s.getAmount().compareTo(BigDecimal.ZERO) <= 0
                    || s.getAmount().stripTrailingZeros().scale() > 0) {
                throw new AppException(ErrorCode.GROUP_SPLIT_INVALID);
            }
            BigDecimal normalized = s.getAmount().setScale(0, RoundingMode.UNNECESSARY);
            result.put(s.getMemberId(), normalized);
            sum = sum.add(normalized);
        }
        if (sum.compareTo(totalAmount) != 0) {
            throw new AppException(ErrorCode.GROUP_SPLIT_INVALID);
        }
        return result;
    }

    private Map<String, BigDecimal> computeNetBalances(
            String groupId,
            List<ExpenseGroupMember> members,
            boolean includePendingSettlements) {
        Map<String, BigDecimal> nets = new LinkedHashMap<>();
        for (ExpenseGroupMember m : members) {
            nets.put(m.getId(), BigDecimal.ZERO);
        }

        applyDelta(nets, expenseRepository.sumPaid(groupId), 1);
        applyDelta(nets, expenseRepository.sumShares(groupId), -1);
        applyDelta(nets, settlementRepository.sumSent(groupId, GroupSettlementStatus.CONFIRMED), 1);
        applyDelta(nets, settlementRepository.sumReceived(groupId, GroupSettlementStatus.CONFIRMED), -1);

        if (includePendingSettlements) {
            applyDelta(nets, settlementRepository.sumSent(groupId, GroupSettlementStatus.PENDING), 1);
            applyDelta(nets, settlementRepository.sumReceived(groupId, GroupSettlementStatus.PENDING), -1);
        }
        return nets;
    }

    private void applyDelta(Map<String, BigDecimal> nets, List<GroupMemberAmount> rows, int sign) {
        for (GroupMemberAmount row : rows) {
            if (row.getAmount() == null || !nets.containsKey(row.getMemberId())) continue;
            BigDecimal delta = sign > 0 ? row.getAmount() : row.getAmount().negate();
            nets.put(row.getMemberId(), nets.get(row.getMemberId()).add(delta));
        }
    }

    private List<GroupSuggestedPaymentResponse> buildSuggestions(
            ExpenseGroup group,
            List<ExpenseGroupMember> members,
            Map<String, BigDecimal> nets) {
        Map<String, ExpenseGroupMember> byId = new HashMap<>();
        List<Map.Entry<String, BigDecimal>> debtors = new ArrayList<>();
        List<Map.Entry<String, BigDecimal>> creditors = new ArrayList<>();

        for (ExpenseGroupMember m : members) {
            byId.put(m.getId(), m);
            BigDecimal net = nets.getOrDefault(m.getId(), BigDecimal.ZERO);
            if (net.compareTo(BigDecimal.ZERO) < 0) {
                debtors.add(Map.entry(m.getId(), net.abs()));
            } else if (net.compareTo(BigDecimal.ZERO) > 0) {
                creditors.add(Map.entry(m.getId(), net));
            }
        }

        debtors.sort((a, b) -> b.getValue().compareTo(a.getValue()));
        creditors.sort((a, b) -> b.getValue().compareTo(a.getValue()));

        List<GroupSuggestedPaymentResponse> suggestions = new ArrayList<>();
        int i = 0, j = 0;
        BigDecimal debtRem = debtors.isEmpty() ? BigDecimal.ZERO : debtors.get(0).getValue();
        BigDecimal credRem = creditors.isEmpty() ? BigDecimal.ZERO : creditors.get(0).getValue();

        while (i < debtors.size() && j < creditors.size()) {
            BigDecimal pay = debtRem.min(credRem);
            if (pay.compareTo(BigDecimal.ZERO) > 0) {
                ExpenseGroupMember from = byId.get(debtors.get(i).getKey());
                ExpenseGroupMember to = byId.get(creditors.get(j).getKey());
                suggestions.add(GroupSuggestedPaymentResponse.builder()
                        .fromMemberId(from.getId())
                        .toMemberId(to.getId())
                        .amount(pay)
                        .vietQrUrl(buildVietQrUrl(group, from, to, pay))
                        .build());
            }
            debtRem = debtRem.subtract(pay);
            credRem = credRem.subtract(pay);
            if (debtRem.compareTo(BigDecimal.ZERO) == 0 && ++i < debtors.size()) {
                debtRem = debtors.get(i).getValue();
            }
            if (credRem.compareTo(BigDecimal.ZERO) == 0 && ++j < creditors.size()) {
                credRem = creditors.get(j).getValue();
            }
        }
        return suggestions;
    }

    private String buildVietQrUrl(
            ExpenseGroup group,
            ExpenseGroupMember from,
            ExpenseGroupMember to,
            BigDecimal amount) {
        if (to.getBankName() == null || to.getBankAccount() == null
                || amount == null || amount.compareTo(BigDecimal.ZERO) <= 0) {
            return null;
        }
        String addInfo = ExpenseGroupService.displayName(from.getUser()) + " tra nhom " + group.getName();
        String encodedNote = URLEncoder.encode(addInfo, StandardCharsets.UTF_8);
        String encodedName = to.getBankAccountName() != null
                ? URLEncoder.encode(to.getBankAccountName(), StandardCharsets.UTF_8) : "";

        return String.format("https://img.vietqr.io/image/%s-%s-compact2.png?amount=%s&addInfo=%s&accountName=%s",
                to.getBankName().trim(),
                to.getBankAccount().trim(),
                amount.toBigInteger().toString(),
                encodedNote,
                encodedName);
    }

    private boolean matchesExpense(
            GroupExpense existing,
            String name,
            java.time.LocalDate spentOn,
            BigDecimal amount,
            GroupSplitMode splitMode,
            Map<String, BigDecimal> shares) {
        if (!existing.getName().equals(name)
                || !existing.getSpentOn().equals(spentOn)
                || existing.getAmount().compareTo(amount) != 0
                || existing.getSplitMode() != splitMode
                || existing.getShares().size() != shares.size()) {
            return false;
        }
        for (GroupExpenseShare s : existing.getShares()) {
            BigDecimal expected = shares.get(s.getMember().getId());
            if (expected == null || expected.compareTo(s.getAmount()) != 0) {
                return false;
            }
        }
        return true;
    }

    private ExpenseGroup lockGroup(String groupId) {
        return groupRepository.findByIdForUpdate(groupId)
                .orElseThrow(() -> new AppException(ErrorCode.EXPENSE_GROUP_NOT_FOUND));
    }

    private ExpenseGroup requireActiveGroupAndMember(String groupId, String userId) {
        ExpenseGroup group = groupRepository.findByIdAndIsDeletedFalse(groupId)
                .orElseThrow(() -> new AppException(ErrorCode.EXPENSE_GROUP_NOT_FOUND));
        requireActiveMember(groupId, userId);
        return group;
    }

    private ExpenseGroupMember requireActiveMember(String groupId, String userId) {
        return memberRepository.findByExpenseGroup_IdAndUser_IdAndStatus(groupId, userId, Status.ACTIVE)
                .orElseThrow(() -> new AppException(ErrorCode.EXPENSE_GROUP_NOT_FOUND));
    }

    private BigDecimal requirePositiveWholeAmount(BigDecimal amount) {
        if (amount == null || amount.compareTo(BigDecimal.ZERO) <= 0
                || amount.stripTrailingZeros().scale() > 0) {
            throw new AppException(ErrorCode.GROUP_AMOUNT_INVALID);
        }
        return amount.setScale(0, RoundingMode.UNNECESSARY);
    }

    private GroupExpenseResponse expenseView(GroupExpense e) {
        return GroupExpenseResponse.builder()
                .id(e.getId())
                .payerMemberId(e.getPayer().getId())
                .name(e.getName())
                .spentOn(e.getSpentOn())
                .amount(e.getAmount())
                .splitMode(e.getSplitMode())
                .shares(e.getShares().stream()
                        .map(s -> GroupExpenseShareResponse.builder()
                                .memberId(s.getMember().getId())
                                .amount(s.getAmount())
                                .build())
                        .toList())
                .build();
    }

    private GroupSettlementResponse settlementView(ExpenseGroup group, GroupSettlement s) {
        return GroupSettlementResponse.builder()
                .id(s.getId())
                .fromMemberId(s.getFromMember().getId())
                .toMemberId(s.getToMember().getId())
                .amount(s.getAmount())
                .fromWalletId(s.getFromWalletId())
                .toWalletId(s.getToWalletId())
                .vietQrUrl(buildVietQrUrl(group, s.getFromMember(), s.getToMember(), s.getAmount()))
                .status(s.getStatus())
                .createdAt(s.getCreatedAt())
                .reviewedAt(s.getReviewedAt())
                .build();
    }

    private String trimToNull(String value) {
        return (value == null || value.isBlank()) ? null : value.trim();
    }
}