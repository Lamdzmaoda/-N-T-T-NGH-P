package org.example.backend.controller.admin;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import org.example.backend.dto.ApiResponse;
import org.example.backend.dto.request.contact.AdminContactUpdateRequest;
import org.example.backend.dto.response.contact.ContactMessageResponse;
import org.example.backend.service.contact.ContactService;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/admin/contacts")
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
@Tag(name = "Admin Contact", description = "Quản lý tin nhắn liên hệ")
@PreAuthorize("hasRole('ADMIN')")
public class AdminContactController {

    ContactService contactService;

    @GetMapping
    @Operation(summary = "Danh sách liên hệ")
    public ApiResponse<Page<ContactMessageResponse>> getContacts(
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) String status,
            @PageableDefault(size = 10, sort = "create_at", direction = Sort.Direction.DESC) Pageable pageable
    ) {
        return ApiResponse.<Page<ContactMessageResponse>>builder()
                .code(HttpStatus.OK.value())
                .result(contactService.search(keyword, status, pageable))
                .build();
    }

    @GetMapping("/{id}")
    @Operation(summary = "Chi tiết liên hệ")
    public ApiResponse<ContactMessageResponse> getContact(@PathVariable String id) {
        return ApiResponse.<ContactMessageResponse>builder()
                .code(HttpStatus.OK.value())
                .result(contactService.getById(id))
                .build();
    }

    @PatchMapping("/{id}")
    @Operation(summary = "Cập nhật trạng thái / ghi chú liên hệ")
    public ApiResponse<ContactMessageResponse> updateContact(
            @PathVariable String id,
            @RequestBody @Valid AdminContactUpdateRequest request) {
        return ApiResponse.<ContactMessageResponse>builder()
                .code(HttpStatus.OK.value())
                .result(contactService.update(id, request))
                .build();
    }

    @DeleteMapping("/{id}")
    @Operation(summary = "Xóa liên hệ (mềm)")
    public ApiResponse<Void> deleteContact(@PathVariable String id) {
        contactService.delete(id);
        return ApiResponse.<Void>builder()
                .code(HttpStatus.OK.value())
                .message("Đã xóa tin nhắn liên hệ")
                .build();
    }
}
