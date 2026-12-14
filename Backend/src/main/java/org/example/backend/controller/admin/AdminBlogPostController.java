package org.example.backend.controller.admin;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import org.example.backend.dto.ApiResponse;
import org.example.backend.dto.request.blog.AdminBlogPostRequest;
import org.example.backend.dto.request.blog.AdminBlogStatusRequest;
import org.example.backend.dto.response.blog.AdminBlogPostResponse;
import org.example.backend.service.blog.BlogPostService;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/admin/blog-posts")
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
@Tag(name = "Admin Blog CMS", description = "Quản lý bài viết blog")
@PreAuthorize("hasRole('ADMIN')")
public class AdminBlogPostController {

    BlogPostService blogPostService;

    @GetMapping
    @Operation(summary = "Danh sách bài viết (lọc theo từ khóa/trạng thái)")
    public ApiResponse<Page<AdminBlogPostResponse>> getPosts(
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) String status,
            @PageableDefault(size = 10, sort = "update_at", direction = Sort.Direction.DESC) Pageable pageable
    ) {
        return ApiResponse.<Page<AdminBlogPostResponse>>builder()
                .code(HttpStatus.OK.value())
                .result(blogPostService.searchAdmin(keyword, status, pageable))
                .build();
    }

    @GetMapping("/{id}")
    @Operation(summary = "Chi tiết bài viết")
    public ApiResponse<AdminBlogPostResponse> getPost(@PathVariable String id) {
        return ApiResponse.<AdminBlogPostResponse>builder()
                .code(HttpStatus.OK.value())
                .result(blogPostService.getAdminById(id))
                .build();
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Tạo bài viết mới")
    public ApiResponse<AdminBlogPostResponse> createPost(
            @RequestBody @Valid AdminBlogPostRequest request) {
        return ApiResponse.<AdminBlogPostResponse>builder()
                .code(HttpStatus.CREATED.value())
                .result(blogPostService.create(request))
                .build();
    }

    @PutMapping("/{id}")
    @Operation(summary = "Cập nhật bài viết")
    public ApiResponse<AdminBlogPostResponse> updatePost(
            @PathVariable String id,
            @RequestBody @Valid AdminBlogPostRequest request) {
        return ApiResponse.<AdminBlogPostResponse>builder()
                .code(HttpStatus.OK.value())
                .result(blogPostService.update(id, request))
                .build();
    }

    @PatchMapping("/{id}/status")
    @Operation(summary = "Đổi trạng thái xuất bản (DRAFT/PUBLISHED)")
    public ApiResponse<AdminBlogPostResponse> updateStatus(
            @PathVariable String id,
            @RequestBody @Valid AdminBlogStatusRequest request) {
        return ApiResponse.<AdminBlogPostResponse>builder()
                .code(HttpStatus.OK.value())
                .result(blogPostService.updateStatus(id, request))
                .build();
    }

    @DeleteMapping("/{id}")
    @Operation(summary = "Xóa mềm bài viết")
    public ApiResponse<Void> deletePost(@PathVariable String id) {
        blogPostService.delete(id);
        return ApiResponse.<Void>builder()
                .code(HttpStatus.OK.value())
                .message("Đã xóa bài viết")
                .build();
    }
}
