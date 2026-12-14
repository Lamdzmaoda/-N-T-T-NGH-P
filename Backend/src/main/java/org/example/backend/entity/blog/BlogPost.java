package org.example.backend.entity.blog;

import jakarta.persistence.*;
import lombok.*;
import lombok.experimental.FieldDefaults;
import org.example.backend.enums.BlogPostStatus;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.time.LocalDateTime;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
@Entity
@Table(name = "blog_post", indexes = {
        @Index(name = "idx_blog_post_status", columnList = "status"),
        @Index(name = "idx_blog_post_published_at", columnList = "publishedAt"),
        @Index(name = "idx_blog_post_is_deleted", columnList = "isDeleted")
})
public class BlogPost {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    String id;

    @Column(nullable = false, length = 200)
    String title;

    @Column(nullable = false, unique = true, length = 220)
    String slug;

    @Column(length = 500)
    String summary;

    @Column(columnDefinition = "TEXT")
    String contentMarkdown;

    @Column(length = 500)
    String thumbnailUrl;

    // Tags dạng chuỗi, phân tách bằng dấu phẩy. VD: "tiết kiệm,ngân sách"
    @Column(length = 500)
    String tags;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    BlogPostStatus status;

    LocalDateTime publishedAt;

    // Giữ mốc này khi gỡ xuất bản để bài viết chỉ phát thông báo một lần.
    LocalDateTime firstPublishedAt;

    String authorId;
    String authorName;

    @Builder.Default
    @Column(nullable = false)
    Boolean isDeleted = false;

    @CreationTimestamp
    LocalDateTime create_at;

    @UpdateTimestamp
    LocalDateTime update_at;
}
