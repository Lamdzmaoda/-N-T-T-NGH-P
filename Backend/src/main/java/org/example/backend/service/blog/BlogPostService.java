package org.example.backend.service.blog;

import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import lombok.extern.slf4j.Slf4j;
import org.example.backend.constrant.AuditAction;
import org.example.backend.dto.request.blog.AdminBlogPostRequest;
import org.example.backend.dto.request.blog.AdminBlogStatusRequest;
import org.example.backend.dto.response.blog.AdminBlogPostResponse;
import org.example.backend.dto.response.blog.BlogPostPublicResponse;
import org.example.backend.entity.User.User;
import org.example.backend.entity.blog.BlogPost;
import org.example.backend.enums.BlogPostStatus;
import org.example.backend.enums.NotificationType;
import org.example.backend.exception.AppException;
import org.example.backend.exception.ErrorCode;
import org.example.backend.repository.audit.AuditLogRepository;
import org.example.backend.repository.auth.UserRepository;
import org.example.backend.repository.blog.BlogPostRepository;
import org.example.backend.service.admin.AuditLogService;
import org.example.backend.service.notification.NotificationPushService;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Slice;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

import java.text.Normalizer;
import java.time.LocalDateTime;
import java.util.Locale;

@Slf4j
@Service
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class BlogPostService {

    BlogPostRepository blogPostRepository;
    UserRepository userRepository;
    AuditLogService auditLogService;
    AuditLogRepository auditLogRepository;
    NotificationPushService notificationPushService;

    /* ==================== ADMIN ==================== */

    @Transactional(readOnly = true)
    public Page<AdminBlogPostResponse> searchAdmin(String keyword, String status, Pageable pageable) {
        BlogPostStatus statusEnum = parseStatusOrNull(status);
        return blogPostRepository.searchForAdmin(keyword, statusEnum, pageable)
                .map(this::toAdminResponse);
    }

    @Transactional(readOnly = true)
    public AdminBlogPostResponse getAdminById(String id) {
        return toAdminResponse(findActiveById(id));
    }

    @Transactional
    public AdminBlogPostResponse create(AdminBlogPostRequest request) {
        BlogPostStatus status = parseStatusOrDefault(request.getStatus(), BlogPostStatus.DRAFT);
        String slug = resolveUniqueSlug(request.getSlug(), request.getTitle(), null);

        User actor = currentUser();
        BlogPost post = BlogPost.builder()
                .title(request.getTitle().trim())
                .slug(slug)
                .summary(trimToNull(request.getSummary()))
                .contentMarkdown(request.getContentMarkdown())
                .thumbnailUrl(trimToNull(request.getThumbnailUrl()))
                .tags(normalizeTags(request.getTags()))
                .authorId(actor != null ? actor.getId() : null)
                .authorName(actor != null ? displayName(actor) : null)
                .isDeleted(false)
                .build();

        boolean firstPublication = applyPublicationStatus(post, status);
        BlogPost saved = blogPostRepository.save(post);
        if (firstPublication) {
            notifyPublication(saved);
        }
        auditAfterCommit(
                AuditAction.CONTENT_CREATE,
                saved,
                "Tạo bài viết \"" + saved.getTitle() + "\" (" + saved.getStatus() + ")");

        return toAdminResponse(saved);
    }

    @Transactional
    public AdminBlogPostResponse update(String id, AdminBlogPostRequest request) {
        BlogPost post = lockActiveById(id);
        BlogPostStatus newStatus = parseStatusOrDefault(request.getStatus(), post.getStatus());
        String slug = resolveUniqueSlug(request.getSlug(), request.getTitle(), post.getId());

        post.setTitle(request.getTitle().trim());
        post.setSlug(slug);
        post.setSummary(trimToNull(request.getSummary()));
        post.setContentMarkdown(request.getContentMarkdown());
        post.setThumbnailUrl(trimToNull(request.getThumbnailUrl()));
        post.setTags(normalizeTags(request.getTags()));

        boolean firstPublication = applyPublicationStatus(post, newStatus);
        BlogPost saved = blogPostRepository.save(post);
        if (firstPublication) {
            notifyPublication(saved);
        }
        auditAfterCommit(
                AuditAction.CONTENT_UPDATE,
                saved,
                "Cập nhật bài viết \"" + saved.getTitle() + "\" (" + saved.getStatus() + ")");

        return toAdminResponse(saved);
    }

    @Transactional
    public AdminBlogPostResponse updateStatus(String id, AdminBlogStatusRequest request) {
        BlogPost post = lockActiveById(id);
        BlogPostStatus newStatus = parseStatusRequired(request.getStatus());

        boolean firstPublication = applyPublicationStatus(post, newStatus);
        BlogPost saved = blogPostRepository.save(post);
        if (firstPublication) {
            notifyPublication(saved);
        }
        if (newStatus == BlogPostStatus.PUBLISHED) {
            auditAfterCommit(AuditAction.CONTENT_PUBLISH, saved,
                    "Xuất bản bài viết \"" + post.getTitle() + "\"");
        } else {
            auditAfterCommit(AuditAction.CONTENT_UNPUBLISH, saved,
                    "Gỡ xuất bản bài viết \"" + post.getTitle() + "\"");
        }

        return toAdminResponse(saved);
    }

    @Transactional
    public void delete(String id) {
        BlogPost post = lockActiveById(id);
        post.setIsDeleted(true);
        blogPostRepository.save(post);

        auditAfterCommit(
                AuditAction.CONTENT_DELETE,
                post,
                "Xóa (mềm) bài viết \"" + post.getTitle() + "\"");
    }

    /* ==================== PUBLIC ==================== */

    @Transactional(readOnly = true)
    public Page<BlogPostPublicResponse> searchPublished(String keyword, Pageable pageable) {
        return blogPostRepository.searchPublished(keyword, pageable).map(this::toPublicResponse);
    }

    @Transactional(readOnly = true)
    public BlogPostPublicResponse getPublishedBySlug(String slug) {
        BlogPost post = blogPostRepository
                .findBySlugAndStatusAndIsDeletedFalse(slug, BlogPostStatus.PUBLISHED)
                .orElseThrow(() -> new AppException(ErrorCode.BLOG_POST_NOT_FOUND));
        return toPublicResponse(post);
    }

    @Transactional(readOnly = true)
    public BlogPostPublicResponse getPublishedById(String id) {
        return blogPostRepository.findByIdAndStatusAndIsDeletedFalse(id, BlogPostStatus.PUBLISHED)
                .map(this::toPublicResponse)
                .orElseThrow(() -> new AppException(ErrorCode.BLOG_POST_NOT_FOUND));
    }

    /* ==================== HELPERS ==================== */

    private BlogPost lockActiveById(String id) {
        return blogPostRepository.lockActiveById(id)
                .orElseThrow(() -> new AppException(ErrorCode.BLOG_POST_NOT_FOUND));
    }

    private boolean applyPublicationStatus(BlogPost post, BlogPostStatus newStatus) {
        if (post.getFirstPublishedAt() == null && post.getStatus() == BlogPostStatus.PUBLISHED) {
            // Bài đã xuất bản trước khi có tính năng thông báo.
            post.setFirstPublishedAt(post.getPublishedAt() != null ? post.getPublishedAt() : LocalDateTime.now());
        }
        post.setStatus(newStatus);
        if (newStatus != BlogPostStatus.PUBLISHED) {
            post.setPublishedAt(null);
            return false;
        }
        if (post.getPublishedAt() == null) {
            post.setPublishedAt(LocalDateTime.now());
        }
        if (post.getFirstPublishedAt() != null) {
            return false;
        }
        if (post.getId() != null) {
            LocalDateTime previousPublication = auditLogRepository.findFirstBlogPublication(post.getId());
            if (previousPublication != null) {
                post.setFirstPublishedAt(previousPublication);
                return false;
            }
        }
        post.setFirstPublishedAt(post.getPublishedAt());
        return true;
    }

    private void auditAfterCommit(String action, BlogPost post, String detail) {
        String postId = post.getId();
        String title = post.getTitle();
        TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
            @Override
            public void afterCommit() {
                try {
                    auditLogService.record(action, "BLOG_POST", postId, title, detail);
                } catch (RuntimeException ex) {
                    log.warn("Không ghi được nhật ký bài viết {}", postId, ex);
                }
            }
        });
    }

    private void notifyPublication(BlogPost post) {
        String actionUrl = "/blog/" + post.getId();
        Slice<User> recipients = userRepository.findActiveNotificationRecipients(PageRequest.of(0, 100));
        while (true) {
            recipients.forEach(user -> notificationPushService.notifyAfterCommit(
                    user, "Bài viết mới", post.getTitle(), NotificationType.SYSTEM, actionUrl));
            if (!recipients.hasNext()) {
                return;
            }
            recipients = userRepository.findActiveNotificationRecipients(recipients.nextPageable());
        }
    }

    private BlogPost findActiveById(String id) {
        return blogPostRepository.findByIdAndIsDeletedFalse(id)
                .orElseThrow(() -> new AppException(ErrorCode.BLOG_POST_NOT_FOUND));
    }

    private BlogPostStatus parseStatusOrNull(String status) {
        if (status == null || status.isBlank()) return null;
        try {
            return BlogPostStatus.valueOf(status.trim().toUpperCase(Locale.ROOT));
        } catch (IllegalArgumentException ex) {
            throw new AppException(ErrorCode.BLOG_STATUS_INVALID);
        }
    }

    private BlogPostStatus parseStatusOrDefault(String status, BlogPostStatus fallback) {
        if (status == null || status.isBlank()) return fallback;
        return parseStatusRequired(status);
    }

    private BlogPostStatus parseStatusRequired(String status) {
        try {
            return BlogPostStatus.valueOf(status.trim().toUpperCase(Locale.ROOT));
        } catch (Exception ex) {
            throw new AppException(ErrorCode.BLOG_STATUS_INVALID);
        }
    }

    private String resolveUniqueSlug(String requestedSlug, String title, String currentId) {
        String base = slugify((requestedSlug != null && !requestedSlug.isBlank()) ? requestedSlug : title);
        if (base.isBlank()) {
            base = "bai-viet";
        }
        String candidate = base;
        int suffix = 2;
        while (isSlugTaken(candidate, currentId)) {
            candidate = base + "-" + suffix;
            suffix++;
        }
        return candidate;
    }

    private boolean isSlugTaken(String slug, String currentId) {
        if (currentId == null) {
            return blogPostRepository.existsBySlug(slug);
        }
        return blogPostRepository.existsBySlugAndIdNot(slug, currentId);
    }

    private String slugify(String input) {
        if (input == null) return "";
        String normalized = Normalizer.normalize(input, Normalizer.Form.NFD)
                .replaceAll("\\p{M}+", "");
        normalized = normalized.replace('đ', 'd').replace('Đ', 'd');
        normalized = normalized.toLowerCase(Locale.ROOT)
                .replaceAll("[^a-z0-9]+", "-")
                .replaceAll("^-+|-+$", "");
        if (normalized.length() > 200) {
            normalized = normalized.substring(0, 200).replaceAll("-+$", "");
        }
        return normalized;
    }

    private String normalizeTags(String tags) {
        if (tags == null || tags.isBlank()) return null;
        String[] parts = tags.split(",");
        StringBuilder sb = new StringBuilder();
        for (String part : parts) {
            String trimmed = part.trim();
            if (trimmed.isEmpty()) continue;
            if (sb.length() > 0) sb.append(", ");
            sb.append(trimmed);
        }
        String result = sb.toString();
        return result.isEmpty() ? null : (result.length() > 500 ? result.substring(0, 500) : result);
    }

    private String trimToNull(String value) {
        if (value == null) return null;
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }

    private User currentUser() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication == null || !authentication.isAuthenticated()
                || "anonymousUser".equals(authentication.getName())) {
            return null;
        }
        return userRepository.findByUsername(authentication.getName()).orElse(null);
    }

    private String displayName(User user) {
        if (user.getFull_name() != null && !user.getFull_name().isBlank()) {
            return user.getFull_name();
        }
        return user.getUsername();
    }

    private AdminBlogPostResponse toAdminResponse(BlogPost post) {
        return AdminBlogPostResponse.builder()
                .id(post.getId())
                .title(post.getTitle())
                .slug(post.getSlug())
                .summary(post.getSummary())
                .contentMarkdown(post.getContentMarkdown())
                .thumbnailUrl(post.getThumbnailUrl())
                .tags(post.getTags())
                .status(post.getStatus())
                .publishedAt(post.getPublishedAt())
                .authorId(post.getAuthorId())
                .authorName(post.getAuthorName())
                .create_at(post.getCreate_at())
                .update_at(post.getUpdate_at())
                .build();
    }

    private BlogPostPublicResponse toPublicResponse(BlogPost post) {
        return BlogPostPublicResponse.builder()
                .id(post.getId())
                .title(post.getTitle())
                .slug(post.getSlug())
                .summary(post.getSummary())
                .contentMarkdown(post.getContentMarkdown())
                .thumbnailUrl(post.getThumbnailUrl())
                .tags(post.getTags())
                .publishedAt(post.getPublishedAt())
                .authorName(post.getAuthorName())
                .build();
    }
}
