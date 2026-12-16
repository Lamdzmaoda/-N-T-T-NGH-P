package org.example.backend.dto.request.blog;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.*;
import lombok.experimental.FieldDefaults;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class AdminBlogPostRequest {

    @NotBlank(message = "Tiêu đề không được để trống")
    @Size(max = 200, message = "Tiêu đề tối đa 200 ký tự")
    String title;

    @Size(max = 220, message = "Slug tối đa 220 ký tự")
    @Pattern(regexp = "^[a-z0-9]+(?:-[a-z0-9]+)*$", message = "Slug chỉ gồm chữ thường, số và dấu gạch ngang")
    String slug;

    @Size(max = 500, message = "Tóm tắt tối đa 500 ký tự")
    String summary;

    String contentMarkdown;

    @Size(max = 500, message = "Thumbnail tối đa 500 ký tự")
    String thumbnailUrl;

    // Chuỗi tags phân tách bằng dấu phẩy
    @Size(max = 500, message = "Tags tối đa 500 ký tự")
    String tags;

    // DRAFT | PUBLISHED
    String status;
}
