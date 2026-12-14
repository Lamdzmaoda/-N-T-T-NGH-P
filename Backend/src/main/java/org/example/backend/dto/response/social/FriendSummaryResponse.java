package org.example.backend.dto.response.social;

import lombok.*;
import lombok.experimental.FieldDefaults;

@Data @Builder @NoArgsConstructor @AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class FriendSummaryResponse {
    String userId;
    String username;
    String avatarUrl;
    String displayName;
}