package org.example.backend.dto.response.group;

import lombok.*;
import lombok.experimental.FieldDefaults;
import java.time.Instant;

@Data @Builder @NoArgsConstructor @AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class GroupMessageResponse {
    String id;
    String groupId;
    String senderMemberId;
    String senderUserId;
    String senderDisplayName;
    String content;
    String imageUrl;
    String senderAvatarUrl;
    boolean systemMessage;
    Instant createdAt;
}