package org.example.backend.service.social;

import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import org.example.backend.dto.response.social.FriendRequestResponse;
import org.example.backend.dto.response.social.FriendSummaryResponse;
import org.example.backend.dto.response.social.UserSearchResultResponse;
import org.example.backend.entity.User.User;
import org.example.backend.entity.social.Friendship;
import org.example.backend.enums.FriendshipStatus;
import org.example.backend.enums.NotificationType;
import org.example.backend.exception.AppException;
import org.example.backend.exception.ErrorCode;
import org.example.backend.repository.auth.UserRepository;
import org.example.backend.repository.social.FriendshipRepository;
import org.example.backend.service.auth.AuthenticationService;
import org.example.backend.service.notification.NotificationPushService;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;

@Service
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
@Transactional(readOnly = true)
public class FriendService {

    UserRepository userRepository;
    FriendshipRepository friendshipRepository;
    AuthenticationService authenticationService;
    NotificationPushService notificationPushService;

    public List<UserSearchResultResponse> searchUsers(String keyword) {
        User me = authenticationService.getUserByContext();
        String trimmed = keyword == null ? "" : keyword.trim();
        if (trimmed.isEmpty()) return List.of();

        List<User> users = userRepository
                .searchActiveUsersForFriend(trimmed, me.getId(), PageRequest.of(0, 20))
                .getContent();
        if (users.isEmpty()) return List.of();

        List<String> ids = users.stream().map(User::getId).toList();
        Map<String, Friendship> byOtherId = new HashMap<>();
        for (Friendship f : friendshipRepository.findAllBetweenUserAndOthers(me.getId(), ids)) {
            String otherId = f.getRequester().getId().equals(me.getId())
                    ? f.getAddressee().getId()
                    : f.getRequester().getId();
            byOtherId.put(otherId, f);
        }

        return users.stream().map(u -> {
            Friendship f = byOtherId.get(u.getId());
            String relationStatus = "NONE";
            String friendshipId = null;
            if (f != null && f.getStatus() != FriendshipStatus.REJECTED) {
                friendshipId = f.getId();
                if (f.getStatus() == FriendshipStatus.ACCEPTED) {
                    relationStatus = "FRIENDS";
                } else {
                    relationStatus = f.getRequester().getId().equals(me.getId())
                            ? "PENDING_SENT"
                            : "PENDING_RECEIVED";
                }
            }
            return UserSearchResultResponse.builder()
                    .id(u.getId())
                    .username(u.getUsername())
                    .displayName(displayName(u))
                    .relationStatus(relationStatus)
                    .avatarUrl(org.example.backend.service.group.ExpenseGroupService.avatarUrl(u))
                    .friendshipId(friendshipId)
                    .build();
        }).toList();
    }

    public List<FriendSummaryResponse> listFriends() {
        User me = authenticationService.getUserByContext();
        return friendshipRepository.findAcceptedFriendships(me.getId()).stream()
                .map(f -> {
                    User friend = f.getRequester().getId().equals(me.getId()) ? f.getAddressee() : f.getRequester();
                    return FriendSummaryResponse.builder()
                            .userId(friend.getId())
                            .username(friend.getUsername())
                            .displayName(displayName(friend))
                            .avatarUrl(org.example.backend.service.group.ExpenseGroupService.avatarUrl(friend))
                            .build();
                })
                .toList();
    }

    @Transactional
    public FriendRequestResponse sendRequest(String targetUserId) {
        User me = authenticationService.getUserByContext();
        if (me.getId().equals(targetUserId)) {
            throw new AppException(ErrorCode.FRIEND_REQUEST_SELF);
        }
        User target = userRepository.findById(targetUserId)
                .filter(u -> u.getIsActive() == null || u.getIsActive())
                .orElseThrow(() -> new AppException(ErrorCode.USER_NOT_EXISTED));

        Optional<Friendship> existingOpt = friendshipRepository.findBetweenUsers(me.getId(), target.getId());
        Friendship saved;
        if (existingOpt.isPresent()) {
            Friendship existing = existingOpt.get();
            if (existing.getStatus() == FriendshipStatus.ACCEPTED || existing.getStatus() == FriendshipStatus.PENDING) {
                throw new AppException(ErrorCode.FRIEND_REQUEST_EXISTS);
            }
            existing.setRequester(me);
            existing.setAddressee(target);
            existing.setStatus(FriendshipStatus.PENDING);
            saved = friendshipRepository.save(existing);
        } else {
            saved = friendshipRepository.save(Friendship.builder()
                    .requester(me)
                    .addressee(target)
                    .status(FriendshipStatus.PENDING)
                    .build());
        }

        notificationPushService.notify(
                target,
                "Lời mời kết bạn mới",
                displayName(me) + " đã gửi lời mời kết bạn cho bạn.",
                NotificationType.FRIEND_REQUEST,
                "/groups"
        );

        return FriendRequestResponse.builder()
                .id(saved.getId())
                .userId(target.getId())
                .username(target.getUsername())
                .displayName(displayName(target))
                .status(saved.getStatus())
                .createdAt(saved.getCreatedAt())
                .build();
    }

    public List<FriendRequestResponse> getIncomingRequests() {
        User me = authenticationService.getUserByContext();
        return friendshipRepository
                .findByAddressee_IdAndStatusOrderByCreatedAtDesc(me.getId(), FriendshipStatus.PENDING)
                .stream()
                .map(f -> FriendRequestResponse.builder()
                        .id(f.getId())
                        .userId(f.getRequester().getId())
                        .username(f.getRequester().getUsername())
                        .displayName(displayName(f.getRequester()))
                        .status(f.getStatus())
                        .createdAt(f.getCreatedAt())
                        .build())
                .toList();
    }

    public List<FriendRequestResponse> getOutgoingRequests() {
        User me = authenticationService.getUserByContext();
        return friendshipRepository
                .findByRequester_IdAndStatusOrderByCreatedAtDesc(me.getId(), FriendshipStatus.PENDING)
                .stream()
                .map(f -> FriendRequestResponse.builder()
                        .id(f.getId())
                        .userId(f.getAddressee().getId())
                        .username(f.getAddressee().getUsername())
                        .displayName(displayName(f.getAddressee()))
                        .status(f.getStatus())
                        .createdAt(f.getCreatedAt())
                        .build())
                .toList();
    }

    @Transactional
    public FriendRequestResponse acceptRequest(String requestId) {
        User me = authenticationService.getUserByContext();
        Friendship f = friendshipRepository.findById(requestId)
                .orElseThrow(() -> new AppException(ErrorCode.FRIEND_REQUEST_NOT_FOUND));
        if (!f.getAddressee().getId().equals(me.getId())) {
            throw new AppException(ErrorCode.FRIEND_FORBIDDEN);
        }
        if (f.getStatus() == FriendshipStatus.PENDING) {
            f.setStatus(FriendshipStatus.ACCEPTED);
            notificationPushService.notify(
                    f.getRequester(),
                    "Đã chấp nhận kết bạn",
                    displayName(me) + " đã chấp nhận lời mời kết bạn.",
                    NotificationType.FRIEND_REQUEST,
                    "/groups"
            );
        }
        return FriendRequestResponse.builder()
                .id(f.getId())
                .userId(f.getRequester().getId())
                .username(f.getRequester().getUsername())
                .displayName(displayName(f.getRequester()))
                .status(f.getStatus())
                .createdAt(f.getCreatedAt())
                .build();
    }

    @Transactional
    public void rejectRequest(String requestId) {
        User me = authenticationService.getUserByContext();
        Friendship f = friendshipRepository.findById(requestId)
                .orElseThrow(() -> new AppException(ErrorCode.FRIEND_REQUEST_NOT_FOUND));
        if (!f.getAddressee().getId().equals(me.getId())) {
            throw new AppException(ErrorCode.FRIEND_FORBIDDEN);
        }
        if (f.getStatus() == FriendshipStatus.PENDING) {
            f.setStatus(FriendshipStatus.REJECTED);
        }
    }

    @Transactional
    public void cancelSentRequest(String requestId) {
        User me = authenticationService.getUserByContext();
        Friendship f = friendshipRepository.findById(requestId)
                .orElseThrow(() -> new AppException(ErrorCode.FRIEND_REQUEST_NOT_FOUND));
        if (!f.getRequester().getId().equals(me.getId())) {
            throw new AppException(ErrorCode.FRIEND_FORBIDDEN);
        }
        if (f.getStatus() == FriendshipStatus.PENDING) {
            friendshipRepository.delete(f);
        }
    }

    @Transactional
    public void unfriend(String friendUserId) {
        User me = authenticationService.getUserByContext();
        Friendship f = friendshipRepository.findBetweenUsers(me.getId(), friendUserId)
                .filter(item -> item.getStatus() == FriendshipStatus.ACCEPTED)
                .orElseThrow(() -> new AppException(ErrorCode.FRIEND_REQUEST_NOT_FOUND));
        friendshipRepository.delete(f);
    }

    public static String displayName(User user) {
        if (user.getFull_name() != null && !user.getFull_name().isBlank()) {
            return user.getFull_name();
        }
        return user.getUsername() != null ? user.getUsername() : "Thành viên FinFlow";
    }
}