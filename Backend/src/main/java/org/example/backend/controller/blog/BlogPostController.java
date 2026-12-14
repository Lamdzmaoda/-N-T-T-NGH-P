package org.example.backend.controller.blog;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import org.example.backend.dto.ApiResponse;
import org.example.backend.dto.response.blog.BlogPostPublicResponse;
import org.example.backend.service.blog.BlogPostService;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/blog/posts")
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
@Tag(name = "Blog", description = "Đọc bài viết blog (public)")
public class BlogPostController {

    BlogPostService blogPostService;

    @GetMapping
    @Operation(summary = "Danh sách bài viết đã xuất bản")
    public ApiResponse<Page<BlogPostPublicResponse>> getPosts(
            @RequestParam(required = false) String keyword,
            @PageableDefault(size = 10, sort = "publishedAt", direction = Sort.Direction.DESC) Pageable pageable
    ) {
        return ApiResponse.<Page<BlogPostPublicResponse>>builder()
                .code(HttpStatus.OK.value())
                .result(blogPostService.searchPublished(keyword, pageable))
                .build();
    }

    @GetMapping("/{slug}")
    @Operation(summary = "Chi tiết bài viết theo slug")
    public ApiResponse<BlogPostPublicResponse> getPost(@PathVariable String slug) {
        return ApiResponse.<BlogPostPublicResponse>builder()
                .code(HttpStatus.OK.value())
                .result(blogPostService.getPublishedBySlug(slug))
                .build();
    }

    @GetMapping("/id/{id}")
    @Operation(summary = "Chi tiết bài viết theo mã bài")
    public ApiResponse<BlogPostPublicResponse> getPostById(@PathVariable String id) {
        return ApiResponse.<BlogPostPublicResponse>builder()
                .code(HttpStatus.OK.value())
                .result(blogPostService.getPublishedById(id))
                .build();
    }
}
