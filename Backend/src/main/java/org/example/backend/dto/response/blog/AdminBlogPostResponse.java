package org.example.backend.dto.response.blog;

import lombok.*;
import lombok.experimental.FieldDefaults;
import org.example.backend.enums.BlogPostStatus;

import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class AdminBlogPostResponse {
    String id;
    String title;
    String slug;
    String summary;
    String contentMarkdown;
    String thumbnailUrl;
    String tags;
    BlogPostStatus status;
    LocalDateTime publishedAt;
    String authorId;
    String authorName;
    LocalDateTime create_at;
    LocalDateTime update_at;
}
