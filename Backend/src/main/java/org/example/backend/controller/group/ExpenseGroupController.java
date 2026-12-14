package org.example.backend.controller.group;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import org.example.backend.dto.ApiResponse;
import org.example.backend.dto.request.group.ExpenseGroupInvitationRequest;
import org.example.backend.dto.request.group.ExpenseGroupRequest;
import org.example.backend.dto.request.group.ExpenseGroupReviewRequest;
import org.example.backend.dto.request.group.GroupMemberPaymentInfoRequest;
import org.example.backend.dto.response.group.*;
import org.example.backend.service.group.ExpenseGroupService;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/groups")
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
@Tag(name = "Expense Group Management", description = "Quản lý nhóm chi tiêu và lời mời tham gia")
public class ExpenseGroupController {

    ExpenseGroupService expenseGroupService;

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Tạo nhóm chi tiêu")
    public ApiResponse<ExpenseGroupResponse> create(@RequestBody @Valid ExpenseGroupRequest request) {
        return ApiResponse.<ExpenseGroupResponse>builder()
                .code(HttpStatus.CREATED.value())
                .result(expenseGroupService.create(request))
                .build();
    }

    @GetMapping
    @Operation(summary = "Danh sách nhóm của người dùng")
    public ApiResponse<ExpenseGroupPageResponse<ExpenseGroupResponse>> listMine(
            @PageableDefault(size = 20) Pageable pageable) {
        return ApiResponse.<ExpenseGroupPageResponse<ExpenseGroupResponse>>builder()
                .code(HttpStatus.OK.value())
                .result(expenseGroupService.listMine(pageable))
                .build();
    }

    @GetMapping("/{groupId}")
    @Operation(summary = "Chi tiết nhóm chi tiêu")
    public ApiResponse<ExpenseGroupResponse> getGroup(@PathVariable String groupId) {
        return ApiResponse.<ExpenseGroupResponse>builder()
                .code(HttpStatus.OK.value())
                .result(expenseGroupService.getGroup(groupId))
                .build();
    }

    @PostMapping("/{groupId}/invitation")
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Tạo hoặc thay link mời vào nhóm")
    public ApiResponse<ExpenseGroupInvitationResponse> createInvitation(@PathVariable String groupId) {
        return ApiResponse.<ExpenseGroupInvitationResponse>builder()
                .code(HttpStatus.CREATED.value())
                .result(expenseGroupService.createInvitation(groupId))
                .build();
    }

    @DeleteMapping("/{groupId}/invitation")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "Thu hồi link mời vào nhóm")
    public void revokeInvitation(@PathVariable String groupId) {
        expenseGroupService.revokeInvitation(groupId);
    }

    @PostMapping("/invitations/preview")
    @Operation(summary = "Xem thông tin lời mời vào nhóm")
    public ApiResponse<ExpenseGroupInvitationPreviewResponse> previewInvitation(
            @RequestBody @Valid ExpenseGroupInvitationRequest request) {
        return ApiResponse.<ExpenseGroupInvitationPreviewResponse>builder()
                .code(HttpStatus.OK.value())
                .result(expenseGroupService.previewInvitation(request))
                .build();
    }

    @PostMapping("/invitations/join")
    @Operation(summary = "Gửi yêu cầu tham gia nhóm")
    public ApiResponse<ExpenseGroupMemberResponse> requestJoin(
            @RequestBody @Valid ExpenseGroupInvitationRequest request) {
        return ApiResponse.<ExpenseGroupMemberResponse>builder()
                .code(HttpStatus.OK.value())
                .result(expenseGroupService.requestJoin(request))
                .build();
    }

    @GetMapping("/{groupId}/join-requests")
    @Operation(summary = "Danh sách yêu cầu tham gia đang chờ")
    public ApiResponse<ExpenseGroupPageResponse<ExpenseGroupMemberResponse>> getPendingRequests(
            @PathVariable String groupId,
            @PageableDefault(size = 20) Pageable pageable) {
        return ApiResponse.<ExpenseGroupPageResponse<ExpenseGroupMemberResponse>>builder()
                .code(HttpStatus.OK.value())
                .result(expenseGroupService.getPendingRequests(groupId, pageable))
                .build();
    }

    @PatchMapping("/{groupId}/join-requests/{requestId}")
    @Operation(summary = "Duyệt hoặc từ chối yêu cầu tham gia nhóm")
    public ApiResponse<ExpenseGroupMemberResponse> review(
            @PathVariable String groupId,
            @PathVariable String requestId,
            @RequestBody @Valid ExpenseGroupReviewRequest request) {
        return ApiResponse.<ExpenseGroupMemberResponse>builder()
                .code(HttpStatus.OK.value())
                .result(expenseGroupService.review(groupId, requestId, request))
                .build();
    }
    @PutMapping("/{groupId}/me/payment-info")
    @Operation(summary = "Cập nhật thông tin tài khoản ngân hàng nhận VietQR trong nhóm")
    public ApiResponse<Void> updateMyPaymentInfo(
            @PathVariable String groupId,
            @RequestBody @Valid GroupMemberPaymentInfoRequest request) {
        expenseGroupService.updateMyPaymentInfo(groupId, request);
        return ApiResponse.<Void>builder()
                .code(HttpStatus.OK.value())
                .build();
    }

    @DeleteMapping("/{groupId}/members/me")
    @Operation(summary = "Thành viên tự rời nhóm (khi đã tất toán hết công nợ)")
    public ApiResponse<Void> leaveGroup(@PathVariable String groupId) {
        expenseGroupService.leaveGroup(groupId);
        return ApiResponse.<Void>builder()
                .code(HttpStatus.OK.value())
                .build();
    }

    @DeleteMapping("/{groupId}/members/{memberId}")
    @Operation(summary = "Chủ nhóm xóa thành viên khỏi nhóm (khi đã tất toán hết công nợ)")
    public ApiResponse<Void> removeMember(
            @PathVariable String groupId,
            @PathVariable String memberId) {
        expenseGroupService.removeMember(groupId, memberId);
        return ApiResponse.<Void>builder()
                .code(HttpStatus.OK.value())
                .build();
    }
    @PostMapping("/{groupId}/invite-friend")
    @Operation(summary = "Chủ nhóm thêm bạn bè vào nhóm")
    public ApiResponse<ExpenseGroupMemberResponse> inviteFriend(
            @PathVariable String groupId,
            @RequestBody @Valid org.example.backend.dto.request.group.InviteFriendToGroupRequest request) {
        return ApiResponse.<ExpenseGroupMemberResponse>builder()
                .code(HttpStatus.OK.value())
                .result(expenseGroupService.inviteFriend(groupId, request))
                .build();
    }
    @GetMapping("/invitations/received")
    @Operation(summary = "Danh sách lời mời vào nhóm mà tôi nhận được")
    public ApiResponse<List<ReceivedGroupInvitationResponse>> listReceivedInvitations() {
        return ApiResponse.<List<org.example.backend.dto.response.group.ReceivedGroupInvitationResponse>>builder()
                .code(HttpStatus.OK.value())
                .result(expenseGroupService.listReceivedInvitations())
                .build();
    }

    @PatchMapping("/invitations/{invitationId}")
    @Operation(summary = "Người được mời xác nhận hoặc từ chối lời mời vào nhóm")
    public ApiResponse<ExpenseGroupMemberResponse> respondToInvitation(
            @PathVariable String invitationId,
            @RequestBody @Valid org.example.backend.dto.request.group.ExpenseGroupReviewRequest request) {
        return ApiResponse.<ExpenseGroupMemberResponse>builder()
                .code(HttpStatus.OK.value())
                .result(expenseGroupService.respondToInvitation(invitationId, request))
                .build();
    }
    @PatchMapping("/{groupId}")
    @Operation(summary = "Chủ nhóm đổi tên nhóm chi tiêu")
    public ApiResponse<ExpenseGroupResponse> renameGroup(
            @PathVariable String groupId,
            @RequestBody @Valid ExpenseGroupRequest request) {
        return ApiResponse.<ExpenseGroupResponse>builder()
                .code(HttpStatus.OK.value())
                .result(expenseGroupService.renameGroup(groupId, request))
                .build();
    }

    @DeleteMapping("/{groupId}")
    @Operation(summary = "Chủ nhóm giải tán nhóm (khi mọi thành viên đã tất toán công nợ)")
    public ApiResponse<Void> deleteGroup(@PathVariable String groupId) {
        expenseGroupService.deleteGroup(groupId);
        return ApiResponse.<Void>builder()
                .code(HttpStatus.OK.value())
                .build();
    }
}