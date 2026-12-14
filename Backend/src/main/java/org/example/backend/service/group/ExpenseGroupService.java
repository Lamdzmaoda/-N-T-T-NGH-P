package org.example.backend.service.group;

import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import org.example.backend.dto.request.group.*;
import org.example.backend.dto.response.group.*;
import org.example.backend.entity.User.User;
import org.example.backend.entity.group.ExpenseGroup;
import org.example.backend.entity.group.ExpenseGroupMember;
import org.example.backend.entity.group.ExpenseGroupMember.Status;
import org.example.backend.enums.ExpenseGroupReviewDecision;
import org.example.backend.enums.ExpenseGroupType;
import org.example.backend.exception.AppException;
import org.example.backend.exception.ErrorCode;
import org.example.backend.repository.auth.UserRepository;
import org.example.backend.repository.group.ExpenseGroupMemberRepository;
import org.example.backend.repository.group.ExpenseGroupRepository;
import org.example.backend.repository.group.FamilyTransactionShareRepository;
import org.example.backend.repository.social.FriendshipRepository;
import org.example.backend.service.auth.AuthenticationService;
import org.example.backend.service.notification.NotificationPushService;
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
import java.util.List;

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
    FriendshipRepository friendshipRepository;
    UserRepository userRepository;
    NotificationPushService notificationPushService;
    FamilyTransactionShareRepository familyShareRepository;
    FamilySnapshotService snapshots;
    FamilyRealtimeService realtime;


    @Transactional
    public ExpenseGroupResponse create(ExpenseGroupRequest request) {
        User owner = authenticationService.getUserByContext();
        ExpenseGroup group = groupRepository.save(ExpenseGroup.builder()
                .name(request.getName().strip())
                .owner(owner)
                .groupType(request.getGroupType() == null
                        ? ExpenseGroupType.BILL_SPLIT : request.getGroupType())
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

        ExpenseGroupMember me = memberRepository
                .findByExpenseGroup_IdAndUser_IdAndStatus(groupId, userId, Status.ACTIVE)
                .orElseThrow(() -> new AppException(ErrorCode.EXPENSE_GROUP_NOT_FOUND));

        return ExpenseGroupResponse.builder()
                .id(group.getId())
                .name(group.getName())
                .groupType(group.getGroupType())
                .ownerDisplayName(displayName(group.getOwner()))
                .owner(group.getOwner().getId().equals(userId))
                .myBankName(me.getBankName())
                .myBankAccount(me.getBankAccount())
                .myBankAccountName(me.getBankAccountName())
                .invitedUserIds(
                        group.getOwner().getId().equals(userId)
                                ? memberRepository.findByExpenseGroup_IdAndStatusOrderByIdAsc(groupId, Status.INVITED)
                                .stream()
                                .map(m -> m.getUser().getId())
                                .toList()
                                : List.of()
                )
                .build();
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
        if (target == Status.ACTIVE) realtime.membershipChanged(membership.getExpenseGroup(), null);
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
        finishDeparture(group, member);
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
        finishDeparture(group, member);
    }

    private void finishDeparture(ExpenseGroup group, ExpenseGroupMember member) {
        String groupId = group.getId();
        if (group.getGroupType() == ExpenseGroupType.FAMILY_FINANCE) {
            snapshots.archive(member);
        } else if (ledgerService.hasOpenBalanceOrPendingSettlement(groupId, member.getId())) {
            throw new AppException(ErrorCode.GROUP_MEMBER_HAS_OPEN_BALANCE);
        }
        member.setStatus(Status.LEFT);
        realtime.membershipChanged(group, member.getUser().getId());
    }
    @Transactional
    public ExpenseGroupMemberResponse inviteFriend(String groupId, InviteFriendToGroupRequest request) {
        ExpenseGroup group = findOwnedGroupForUpdate(groupId);
        String ownerId = group.getOwner().getId();
        String friendUserId = request.getFriendUserId();

        if (!friendshipRepository.existsAcceptedBetween(ownerId, friendUserId)) {
            throw new AppException(ErrorCode.FRIEND_NOT_ACCEPTED);
        }

        User friend = userRepository.findById(friendUserId)
                .filter(u -> u.getIsActive() == null || u.getIsActive())
                .orElseThrow(() -> new AppException(ErrorCode.USER_NOT_EXISTED));

        ExpenseGroupMember existing = memberRepository.findByExpenseGroup_IdAndUser_Id(groupId, friendUserId)
                .orElse(null);

        ExpenseGroupMember member;
        if (existing != null) {
            if (existing.getStatus() == Status.ACTIVE) {
                throw new AppException(ErrorCode.GROUP_MEMBER_ALREADY_EXISTS);
            }
            if (existing.getStatus() == Status.INVITED) {
                throw new AppException(ErrorCode.GROUP_INVITATION_ALREADY_SENT);
            }
            // Nếu bạn bè đã gửi yêu cầu xin vào trước đó (PENDING), mời lại sẽ duyệt vào nhóm luôn
            Status nextStatus = existing.getStatus() == Status.PENDING ? Status.ACTIVE : Status.INVITED;
            existing.setStatus(nextStatus);
            member = existing;
        } else {
            member = createMembership(group, friend, Status.INVITED);
        }
        if (member.getStatus() == Status.ACTIVE) realtime.membershipChanged(group, null);

        notificationPushService.notify(
                friend,
                member.getStatus() == Status.ACTIVE
                        ? "Bạn đã được duyệt vào nhóm " + group.getName()
                        : "Lời mời tham gia nhóm " + group.getName(),
                member.getStatus() == Status.ACTIVE
                        ? displayName(group.getOwner()) + " đã chấp nhận bạn vào nhóm chi tiêu " + group.getName() + "."
                        : displayName(group.getOwner()) + " đã mời bạn tham gia nhóm chi tiêu " + group.getName() + ".",
                org.example.backend.enums.NotificationType.GROUP_INVITATION,
                "/groups"
        );
        return memberView(member);
    }

    @Transactional(readOnly = true)
    public List<ReceivedGroupInvitationResponse> listReceivedInvitations() {
        String userId = authenticationService.getUserByContext().getId();
        return memberRepository
                .findByUser_IdAndStatusAndExpenseGroup_IsDeletedFalseOrderByCreatedAtDesc(userId, Status.INVITED)
                .stream()
                .map(m -> org.example.backend.dto.response.group.ReceivedGroupInvitationResponse.builder()
                        .id(m.getId())
                        .groupId(m.getExpenseGroup().getId())
                        .groupName(m.getExpenseGroup().getName())
                        .ownerDisplayName(displayName(m.getExpenseGroup().getOwner()))
                        .createdAt(m.getCreatedAt())
                        .build())
                .toList();
    }

    @Transactional
    public ExpenseGroupMemberResponse respondToInvitation(
            String invitationId,
            org.example.backend.dto.request.group.ExpenseGroupReviewRequest request) {
        String userId = authenticationService.getUserByContext().getId();
        ExpenseGroupMember member = memberRepository.findById(invitationId)
                .filter(m -> m.getUser().getId().equals(userId))
                .filter(m -> !m.getExpenseGroup().isDeleted())
                .orElseThrow(() -> new AppException(ErrorCode.EXPENSE_GROUP_REQUEST_NOT_FOUND));

        if (member.getStatus() != Status.INVITED) {
            throw new AppException(ErrorCode.EXPENSE_GROUP_REQUEST_REVIEWED);
        }

        boolean approved = request.getDecision() == org.example.backend.enums.ExpenseGroupReviewDecision.APPROVE;
        member.setStatus(approved ? Status.ACTIVE : Status.REJECTED);
        if (approved) realtime.membershipChanged(member.getExpenseGroup(), null);

        notificationPushService.notify(
                member.getExpenseGroup().getOwner(),
                approved ? "Thành viên mới đã vào nhóm" : "Lời mời nhóm bị từ chối",
                displayName(member.getUser())
                        + (approved ? " đã đồng ý tham gia nhóm " : " đã từ chối lời mời vào nhóm ")
                        + member.getExpenseGroup().getName() + ".",
                org.example.backend.enums.NotificationType.GROUP_INVITATION,
                "/groups"
        );
        return memberView(member);
    }
    @Transactional
    public ExpenseGroupResponse renameGroup(String groupId, ExpenseGroupRequest request) {
        ExpenseGroup group = findOwnedGroupForUpdate(groupId);
        group.setName(request.getName().strip());
        return groupView(group, group.getOwner().getId());
    }

    @Transactional
    public void deleteGroup(String groupId) {
        ExpenseGroup group = findOwnedGroupForUpdate(groupId);

        if (group.getGroupType() == ExpenseGroupType.FAMILY_FINANCE) {
            realtime.disband(groupId);
            snapshots.purge(groupId);
            familyShareRepository.revokeForGroup(groupId, group.getOwner().getId());
        } else {
            List<ExpenseGroupMember> activeMembers = memberRepository
                    .findByExpenseGroup_IdAndStatusOrderByIdAsc(groupId, Status.ACTIVE);
            for (ExpenseGroupMember member : activeMembers) {
                if (ledgerService.hasOpenBalanceOrPendingSettlement(groupId, member.getId())) {
                    throw new AppException(ErrorCode.GROUP_MEMBER_HAS_OPEN_BALANCE);
                }
            }
        }

        group.setDeleted(true);
        group.setInviteTokenHash(null);
        group.setInviteExpiresAt(null);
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
                .groupType(group.getGroupType())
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
    public static String avatarUrl(User user) {
        return user.getProfile() != null ? user.getProfile().getAvatar_url() : null;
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