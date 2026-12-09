package org.example.backend.service.group;

import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import org.example.backend.dto.request.group.ExpenseGroupInvitationRequest;
import org.example.backend.dto.request.group.ExpenseGroupRequest;
import org.example.backend.dto.request.group.ExpenseGroupReviewRequest;
import org.example.backend.dto.request.group.GroupMemberPaymentInfoRequest;
import org.example.backend.dto.response.group.ExpenseGroupInvitationPreviewResponse;
import org.example.backend.dto.response.group.ExpenseGroupInvitationResponse;
import org.example.backend.dto.response.group.ExpenseGroupMemberResponse;
import org.example.backend.dto.response.group.ExpenseGroupPageResponse;
import org.example.backend.dto.response.group.ExpenseGroupResponse;
import org.example.backend.entity.User.User;
import org.example.backend.entity.group.ExpenseGroup;
import org.example.backend.entity.group.ExpenseGroupMember;
import org.example.backend.entity.group.ExpenseGroupMember.Status;
import org.example.backend.enums.ExpenseGroupReviewDecision;
import org.example.backend.exception.AppException;
import org.example.backend.exception.ErrorCode;
import org.example.backend.repository.group.ExpenseGroupMemberRepository;
import org.example.backend.repository.group.ExpenseGroupRepository;
import org.example.backend.service.auth.AuthenticationService;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Duration;
import java.time.Instant;
import java.util.Base64;
import java.util.HexFormat;

@Service
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
@Transactional(readOnly = true)
public class ExpenseGroupService {

    private static final SecureRandom RANDOM = new SecureRandom();
    private static final Duration INVITATION_LIFETIME = Duration.ofDays(7);

    ExpenseGroupRepository groupRepository;
    ExpenseGroupMemberRepository memberRepository;
    AuthenticationService authenticationService;
    ExpenseGroupLedgerService ledgerService;

    @Transactional
    public ExpenseGroupResponse create(ExpenseGroupRequest request) {
        User owner = authenticationService.getUserByContext();
        ExpenseGroup group = groupRepository.save(ExpenseGroup.builder()
                .name(request.getName().strip())
                .owner(owner)
                .build());

        createMembership(group, owner, Status.ACTIVE);
        return groupView(group, owner.getId());
    }

    public ExpenseGroupPageResponse<ExpenseGroupResponse> listMine(Pageable pageable) {
        String userId = authenticationService.getUserByContext().getId();
        return ExpenseGroupPageResponse.from(memberRepository
                .findByUser_IdAndStatusAndExpenseGroup_IsDeletedFalseOrderByCreatedAtDesc(
                        userId, Status.ACTIVE, pageable)
                .map(membership -> groupView(membership.getExpenseGroup(), userId)));
    }

    public ExpenseGroupResponse getGroup(String groupId) {
        String userId = authenticationService.getUserByContext().getId();
        ExpenseGroup group = groupRepository.findByIdAndIsDeletedFalse(groupId)
                .orElseThrow(() -> new AppException(ErrorCode.EXPENSE_GROUP_NOT_FOUND));

        if (!memberRepository.existsByExpenseGroup_IdAndUser_IdAndStatus(groupId, userId, Status.ACTIVE)) {
            throw new AppException(ErrorCode.EXPENSE_GROUP_NOT_FOUND);
        }
        return groupView(group, userId);
    }

    @Transactional
    public ExpenseGroupInvitationResponse createInvitation(String groupId) {
        ExpenseGroup group = findOwnedGroupForUpdate(groupId);

        byte[] entropy = new byte[32];
        RANDOM.nextBytes(entropy);
        String token = Base64.getUrlEncoder().withoutPadding().encodeToString(entropy);
        Instant expiresAt = Instant.now().plus(INVITATION_LIFETIME);

        group.setInviteTokenHash(hash(token));
        group.setInviteExpiresAt(expiresAt);

        return ExpenseGroupInvitationResponse.builder()
                .token(token)
                .expiresAt(expiresAt)
                .build();
    }

    @Transactional
    public void revokeInvitation(String groupId) {
        ExpenseGroup group = findOwnedGroupForUpdate(groupId);
        group.setInviteTokenHash(null);
        group.setInviteExpiresAt(null);
    }

    public ExpenseGroupInvitationPreviewResponse previewInvitation(ExpenseGroupInvitationRequest request) {
        ExpenseGroup group = groupRepository.findByInviteTokenHashAndIsDeletedFalse(hash(request.getToken()))
                .orElseThrow(() -> new AppException(ErrorCode.EXPENSE_GROUP_INVITE_INVALID));

        requireLiveInvitation(group);

        return ExpenseGroupInvitationPreviewResponse.builder()
                .name(group.getName())
                .ownerDisplayName(displayName(group.getOwner()))
                .expiresAt(group.getInviteExpiresAt())
                .build();
    }

    @Transactional
    public ExpenseGroupMemberResponse requestJoin(ExpenseGroupInvitationRequest request) {
        User user = authenticationService.getUserByContext();
        String tokenHash = hash(request.getToken());

        String groupId = groupRepository.findIdByInviteTokenHash(tokenHash)
                .orElseThrow(() -> new AppException(ErrorCode.EXPENSE_GROUP_INVITE_INVALID));
        ExpenseGroup group = groupRepository.findByIdForUpdate(groupId)
                .orElseThrow(() -> new AppException(ErrorCode.EXPENSE_GROUP_INVITE_INVALID));

        if (!tokenHash.equals(group.getInviteTokenHash())) {
            throw new AppException(ErrorCode.EXPENSE_GROUP_INVITE_INVALID);
        }
        requireLiveInvitation(group);

        ExpenseGroupMember membership = memberRepository.findByExpenseGroup_IdAndUser_Id(groupId, user.getId())
                .map(existing -> {
                    if (existing.getStatus() == Status.REJECTED || existing.getStatus() == Status.LEFT) {
                        existing.setStatus(Status.PENDING);
                    }
                    return existing;
                })
                .orElseGet(() -> createMembership(group, user, Status.PENDING));
        return memberView(membership);
    }

    public ExpenseGroupPageResponse<ExpenseGroupMemberResponse> getPendingRequests(String groupId, Pageable pageable) {
        String userId = authenticationService.getUserByContext().getId();
        ExpenseGroup group = groupRepository.findByIdAndIsDeletedFalse(groupId)
                .orElseThrow(() -> new AppException(ErrorCode.EXPENSE_GROUP_NOT_FOUND));

        requireOwner(group, userId);

        return ExpenseGroupPageResponse.from(memberRepository
                .findByExpenseGroup_IdAndStatusOrderByCreatedAtAsc(groupId, Status.PENDING, pageable)
                .map(this::memberView));
    }

    @Transactional
    public ExpenseGroupMemberResponse review(String groupId, String requestId, ExpenseGroupReviewRequest request) {
        findOwnedGroupForUpdate(groupId);

        ExpenseGroupMember membership = memberRepository.findByIdAndExpenseGroup_Id(requestId, groupId)
                .orElseThrow(() -> new AppException(ErrorCode.EXPENSE_GROUP_REQUEST_NOT_FOUND));
        Status target = request.getDecision() == ExpenseGroupReviewDecision.APPROVE
                ? Status.ACTIVE
                : Status.REJECTED;

        if (membership.getStatus() == target) {
            return memberView(membership);
        }
        if (membership.getStatus() != Status.PENDING) {
            throw new AppException(ErrorCode.EXPENSE_GROUP_REQUEST_REVIEWED);
        }

        membership.setStatus(target);
        return memberView(membership);
    }
    @Transactional
    public void updateMyPaymentInfo(String groupId, GroupMemberPaymentInfoRequest request) {
        String userId = authenticationService.getUserByContext().getId();
        groupRepository.findByIdAndIsDeletedFalse(groupId)
                .orElseThrow(() -> new AppException(ErrorCode.EXPENSE_GROUP_NOT_FOUND));
        ExpenseGroupMember member = memberRepository.findByExpenseGroup_IdAndUser_IdAndStatus(groupId, userId, Status.ACTIVE)
                .orElseThrow(() -> new AppException(ErrorCode.EXPENSE_GROUP_NOT_FOUND));

        member.setBankName(request.getBankName().trim());
        member.setBankAccount(request.getBankAccount().trim());
        member.setBankAccountName(request.getBankAccountName() == null || request.getBankAccountName().isBlank()
                ? null : request.getBankAccountName().trim());
    }
    @Transactional
    public void leaveGroup(String groupId) {
        String userId = authenticationService.getUserByContext().getId();
        ExpenseGroup group = groupRepository.findByIdForUpdate(groupId)
                .orElseThrow(() -> new AppException(ErrorCode.EXPENSE_GROUP_NOT_FOUND));
        if (group.getOwner().getId().equals(userId)) {
            throw new AppException(ErrorCode.GROUP_OWNER_CANNOT_LEAVE);
        }
        ExpenseGroupMember member = memberRepository.findByExpenseGroup_IdAndUser_IdAndStatus(groupId, userId, Status.ACTIVE)
                .orElseThrow(() -> new AppException(ErrorCode.EXPENSE_GROUP_NOT_FOUND));
        if (ledgerService.hasOpenBalanceOrPendingSettlement(groupId, member.getId())) {
            throw new AppException(ErrorCode.GROUP_MEMBER_HAS_OPEN_BALANCE);
        }
        member.setStatus(Status.LEFT);
    }
    @Transactional
    public void removeMember(String groupId, String memberId) {
        ExpenseGroup group = findOwnedGroupForUpdate(groupId);
        ExpenseGroupMember member = memberRepository.findByIdAndExpenseGroup_Id(memberId, groupId)
                .filter(m -> m.getStatus() == Status.ACTIVE)
                .orElseThrow(() -> new AppException(ErrorCode.GROUP_MEMBER_INVALID));
        if (member.getUser().getId().equals(group.getOwner().getId())) {
            throw new AppException(ErrorCode.GROUP_OWNER_CANNOT_LEAVE);
        }
        if (ledgerService.hasOpenBalanceOrPendingSettlement(groupId, member.getId())) {
            throw new AppException(ErrorCode.GROUP_MEMBER_HAS_OPEN_BALANCE);
        }
        member.setStatus(Status.LEFT);
    }
    private ExpenseGroupMember createMembership(ExpenseGroup group, User user, Status status) {
        return memberRepository.save(ExpenseGroupMember.builder()
                .expenseGroup(group)
                .user(user)
                .status(status)
                .build());
    }

    private ExpenseGroup findOwnedGroupForUpdate(String groupId) {
        String userId = authenticationService.getUserByContext().getId();
        ExpenseGroup group = groupRepository.findByIdForUpdate(groupId)
                .orElseThrow(() -> new AppException(ErrorCode.EXPENSE_GROUP_NOT_FOUND));

        requireOwner(group, userId);
        return group;
    }

    private void requireOwner(ExpenseGroup group, String userId) {
        if (!group.getOwner().getId().equals(userId)) {
            throw new AppException(ErrorCode.EXPENSE_GROUP_NOT_FOUND);
        }
    }

    private void requireLiveInvitation(ExpenseGroup group) {
        Instant expiresAt = group.getInviteExpiresAt();
        if (expiresAt == null || !expiresAt.isAfter(Instant.now())) {
            throw new AppException(ErrorCode.EXPENSE_GROUP_INVITE_INVALID);
        }
    }

    private ExpenseGroupResponse groupView(ExpenseGroup group, String userId) {
        return ExpenseGroupResponse.builder()
                .id(group.getId())
                .name(group.getName())
                .ownerDisplayName(displayName(group.getOwner()))
                .owner(group.getOwner().getId().equals(userId))
                .build();
    }

    private ExpenseGroupMemberResponse memberView(ExpenseGroupMember membership) {
        return ExpenseGroupMemberResponse.builder()
                .id(membership.getId())
                .groupId(membership.getExpenseGroup().getId())
                .displayName(displayName(membership.getUser()))
                .status(membership.getStatus())
                .build();
    }

    static String displayName(User user) {
        String name = user.getFull_name();
        if (name != null && !name.isBlank()) {
            return name;
        }

        String username = user.getUsername();
        return username == null || username.contains("@") ? "Thành viên FinFlow" : username;
    }

    private static String hash(String token) {
        try {
            byte[] digest = MessageDigest.getInstance("SHA-256")
                    .digest(token.getBytes(StandardCharsets.US_ASCII));
            return HexFormat.of().formatHex(digest);
        } catch (NoSuchAlgorithmException exception) {
            throw new IllegalStateException("SHA-256 is unavailable", exception);
        }
    }
}