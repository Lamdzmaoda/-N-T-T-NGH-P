package org.example.backend.service.blog;

import org.example.backend.dto.request.blog.AdminBlogPostRequest;
import org.example.backend.dto.request.blog.AdminBlogStatusRequest;
import org.example.backend.dto.response.notification.NotificationResponse;
import org.example.backend.entity.Notification;
import org.example.backend.entity.User.User;
import org.example.backend.entity.blog.BlogPost;
import org.example.backend.enums.BlogPostStatus;
import org.example.backend.enums.NotificationType;
import org.example.backend.repository.audit.AuditLogRepository;
import org.example.backend.repository.auth.UserRepository;
import org.example.backend.repository.blog.BlogPostRepository;
import org.example.backend.service.admin.AuditLogService;
import org.example.backend.service.notification.NotificationPushService;
import org.example.backend.service.notification.NotificationService;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.SliceImpl;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.argThat;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;

class BlogPostServiceTest {
    private final BlogPostRepository posts = mock(BlogPostRepository.class);
    private final UserRepository users = mock(UserRepository.class);
    private final AuditLogService audit = mock(AuditLogService.class);
    private final AuditLogRepository history = mock(AuditLogRepository.class);
    private final NotificationPushService notifications = mock(NotificationPushService.class);
    private final BlogPostService service = new BlogPostService(posts, users, audit, history, notifications);

    @BeforeEach
    void setUp() {
        TransactionSynchronizationManager.initSynchronization();
        when(posts.save(any(BlogPost.class))).thenAnswer(invocation -> {
            BlogPost post = invocation.getArgument(0);
            if (post.getId() == null) {
                post.setId("article-id");
            }
            return post;
        });
    }

    @AfterEach
    void tearDown() {
        TransactionSynchronizationManager.clearSynchronization();
    }

    @Test
    void creatingDraftDoesNotNotifyReaders() {
        var result = service.create(request("DRAFT"));

        assertEquals(BlogPostStatus.DRAFT, result.getStatus());
        assertNull(result.getPublishedAt());
        verifyNoInteractions(notifications);
    }

    @Test
    void creatingPublishedPostNotifiesAllRecipientsWithStableLink() {
        User first = User.builder().id("reader-1").build();
        User second = User.builder().id("reader-2").build();
        var firstPage = PageRequest.of(0, 100);
        var secondPage = firstPage.next();
        when(users.findActiveNotificationRecipients(firstPage))
                .thenReturn(new SliceImpl<>(List.of(first), firstPage, true));
        when(users.findActiveNotificationRecipients(secondPage))
                .thenReturn(new SliceImpl<>(List.of(second), secondPage, false));

        service.create(request("PUBLISHED"));

        verifyPublication(first);
        verifyPublication(second);
        verifyNoMoreInteractions(notifications);
    }

    @Test
    void editingDraftToPublishedNotifiesOnceAcrossEditsAndRepublishing() {
        BlogPost post = existingDraft();
        User reader = User.builder().id("reader").build();
        when(users.findActiveNotificationRecipients(any())).thenReturn(new SliceImpl<>(List.of(reader)));

        service.update(post.getId(), request("PUBLISHED"));
        LocalDateTime firstPublishedAt = post.getFirstPublishedAt();
        assertNotNull(firstPublishedAt);
        service.update(post.getId(), request("PUBLISHED"));
        service.updateStatus(post.getId(), status("DRAFT"));
        assertNull(post.getPublishedAt());
        service.updateStatus(post.getId(), status("PUBLISHED"));

        assertEquals(firstPublishedAt, post.getFirstPublishedAt());
        verifyPublication(reader);
        verifyNoMoreInteractions(notifications);
    }

    @Test
    void statusActionPublishesOnceEvenIfRepeated() {
        BlogPost post = existingDraft();
        User reader = User.builder().id("reader").build();
        when(users.findActiveNotificationRecipients(any())).thenReturn(new SliceImpl<>(List.of(reader)));

        service.updateStatus(post.getId(), status("PUBLISHED"));
        service.updateStatus(post.getId(), status("PUBLISHED"));

        verify(posts, times(2)).lockActiveById(post.getId());
        verifyPublication(reader);
        verifyNoMoreInteractions(notifications);
    }

    @Test
    void republishingHistoricalDraftUsesOriginalPublicationWithoutSendingAgain() {
        BlogPost post = existingDraft();
        LocalDateTime earlierPublication = LocalDateTime.of(2026, 12, 1, 9, 0);
        when(history.findFirstBlogPublication(post.getId())).thenReturn(earlierPublication);

        service.updateStatus(post.getId(), status("PUBLISHED"));

        assertEquals(earlierPublication, post.getFirstPublishedAt());
        verifyNoInteractions(notifications);
    }

    @Test
    void savesNotificationBeforeCommitAndDeliversRealtimeAfterCommit() {
        NotificationService inbox = mock(NotificationService.class);
        SimpMessagingTemplate broker = mock(SimpMessagingTemplate.class);
        BlogPostService publishing = new BlogPostService(posts, users, audit, history,
                new NotificationPushService(inbox, broker));
        BlogPost post = existingDraft();
        User reader = User.builder().id("reader").build();
        when(users.findActiveNotificationRecipients(any())).thenReturn(new SliceImpl<>(List.of(reader)));
        when(inbox.createNotification(reader, "Bài viết mới", "Bài mới", NotificationType.SYSTEM,
                "/blog/article-id", null)).thenReturn(Notification.builder()
                .id("notice-id").user(reader).title("Bài viết mới").message("Bài mới")
                .type(NotificationType.SYSTEM).actionUrl("/blog/article-id").build());

        publishing.updateStatus(post.getId(), status("PUBLISHED"));

        verify(inbox).createNotification(reader, "Bài viết mới", "Bài mới", NotificationType.SYSTEM,
                "/blog/article-id", null);
        verifyNoInteractions(broker, audit);
        TransactionSynchronizationManager.getSynchronizations().forEach(TransactionSynchronization::afterCommit);
        verify(broker).convertAndSendToUser(eq("reader"), eq("/queue/notifications"),
                argThat((NotificationResponse payload) -> payload.getId().equals("notice-id")
                        && payload.getActionUrl().equals("/blog/article-id")));
    }

    private BlogPost existingDraft() {
        BlogPost post = BlogPost.builder().id("article-id").title("Bài mới")
                .slug("bai-moi").status(BlogPostStatus.DRAFT).build();
        when(posts.lockActiveById(post.getId())).thenReturn(Optional.of(post));
        return post;
    }

    private AdminBlogPostRequest request(String status) {
        return AdminBlogPostRequest.builder().title("Bài mới").slug("bai-moi").status(status).build();
    }

    private AdminBlogStatusRequest status(String status) {
        return AdminBlogStatusRequest.builder().status(status).build();
    }

    private void verifyPublication(User recipient) {
        verify(notifications).notifyAfterCommit(recipient, "Bài viết mới", "Bài mới",
                NotificationType.SYSTEM, "/blog/article-id");
    }
}
