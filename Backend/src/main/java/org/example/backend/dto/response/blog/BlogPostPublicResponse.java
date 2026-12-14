package org.example.backend.dto.response.blog;

import lombok.*;
import lombok.experimental.FieldDefaults;

import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class BlogPostPublicResponse {
    String id;
    String title;
    String slug;
    String summary;
    String contentMarkdown;
    String thumbnailUrl;
    String tags;
    LocalDateTime publishedAt;
    String authorName;
}
