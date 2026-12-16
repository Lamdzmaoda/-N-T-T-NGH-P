package org.example.backend.dto.response.social;

import lombok.*;
import lombok.experimental.FieldDefaults;

@Data @Builder @NoArgsConstructor @AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class UserSearchResultResponse {
    String id;
    String username;
    String displayName;
    String avatarUrl;
    String relationStatus; // "NONE" | "PENDING_SENT" | "PENDING_RECEIVED" | "FRIENDS"
    String friendshipId;
}