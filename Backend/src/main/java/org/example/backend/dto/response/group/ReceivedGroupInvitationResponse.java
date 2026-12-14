package org.example.backend.dto.response.group;

import lombok.*;
import lombok.experimental.FieldDefaults;

import java.time.Instant;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class ReceivedGroupInvitationResponse {
    String id;
    String groupId;
    String groupName;
    String ownerDisplayName;
    Instant createdAt;
}