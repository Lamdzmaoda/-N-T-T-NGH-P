package org.example.backend.dto.response.social;

import lombok.*;
import lombok.experimental.FieldDefaults;
import org.example.backend.enums.FriendshipStatus;
import java.time.Instant;

@Data @Builder @NoArgsConstructor @AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class FriendRequestResponse {
    String id;
    String userId;
    String username;
    String displayName;
    FriendshipStatus status;
    Instant createdAt;
}