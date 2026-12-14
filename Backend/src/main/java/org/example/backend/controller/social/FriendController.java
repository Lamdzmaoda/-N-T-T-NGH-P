package org.example.backend.controller.social;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import org.example.backend.dto.ApiResponse;
import org.example.backend.dto.request.social.SendFriendRequest;
import org.example.backend.dto.response.social.FriendRequestResponse;
import org.example.backend.dto.response.social.FriendSummaryResponse;
import org.example.backend.dto.response.social.UserSearchResultResponse;
import org.example.backend.service.social.FriendService;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/friends")
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
@Tag(name = "Friends Management", description = "Tìm kiếm người dùng, lời mời kết bạn và danh sách bạn bè")
public class FriendController {

    FriendService friendService;

    @GetMapping("/search")
    @Operation(summary = "Tìm kiếm người dùng để kết bạn")
    public ApiResponse<List<UserSearchResultResponse>> search(@RequestParam String keyword) {
        return ApiResponse.<List<UserSearchResultResponse>>builder()
                .code(HttpStatus.OK.value())
                .result(friendService.searchUsers(keyword))
                .build();
    }

    @GetMapping
    @Operation(summary = "Danh sách bạn bè đã kết bạn")
    public ApiResponse<List<FriendSummaryResponse>> listFriends() {
        return ApiResponse.<List<FriendSummaryResponse>>builder()
                .code(HttpStatus.OK.value())
                .result(friendService.listFriends())
                .build();
    }

    @GetMapping("/requests/incoming")
    @Operation(summary = "Danh sách lời mời kết bạn nhận được")
    public ApiResponse<List<FriendRequestResponse>> incoming() {
        return ApiResponse.<List<FriendRequestResponse>>builder()
                .code(HttpStatus.OK.value())
                .result(friendService.getIncomingRequests())
                .build();
    }

    @GetMapping("/requests/outgoing")
    @Operation(summary = "Danh sách lời mời kết bạn đã gửi")
    public ApiResponse<List<FriendRequestResponse>> outgoing() {
        return ApiResponse.<List<FriendRequestResponse>>builder()
                .code(HttpStatus.OK.value())
                .result(friendService.getOutgoingRequests())
                .build();
    }

    @PostMapping("/requests")
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Gửi lời mời kết bạn")
    public ApiResponse<FriendRequestResponse> sendRequest(@RequestBody @Valid SendFriendRequest request) {
        return ApiResponse.<FriendRequestResponse>builder()
                .code(HttpStatus.CREATED.value())
                .result(friendService.sendRequest(request.getTargetUserId()))
                .build();
    }

    @PostMapping("/requests/{requestId}/accept")
    @Operation(summary = "Chấp nhận lời mời kết bạn")
    public ApiResponse<FriendRequestResponse> accept(@PathVariable String requestId) {
        return ApiResponse.<FriendRequestResponse>builder()
                .code(HttpStatus.OK.value())
                .result(friendService.acceptRequest(requestId))
                .build();
    }

    @PostMapping("/requests/{requestId}/reject")
    @Operation(summary = "Từ chối lời mời kết bạn")
    public ApiResponse<Void> reject(@PathVariable String requestId) {
        friendService.rejectRequest(requestId);
        return ApiResponse.<Void>builder().code(HttpStatus.OK.value()).build();
    }

    @DeleteMapping("/requests/{requestId}")
    @Operation(summary = "Hủy lời mời kết bạn đã gửi")
    public ApiResponse<Void> cancelSent(@PathVariable String requestId) {
        friendService.cancelSentRequest(requestId);
        return ApiResponse.<Void>builder().code(HttpStatus.OK.value()).build();
    }

    @DeleteMapping("/{friendUserId}")
    @Operation(summary = "Hủy kết bạn")
    public ApiResponse<Void> unfriend(@PathVariable String friendUserId) {
        friendService.unfriend(friendUserId);
        return ApiResponse.<Void>builder().code(HttpStatus.OK.value()).build();
    }
}