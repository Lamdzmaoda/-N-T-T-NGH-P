package org.example.backend.dto.request.social;

import jakarta.validation.constraints.NotBlank;
import lombok.*;
import lombok.experimental.FieldDefaults;

@Data @Builder @NoArgsConstructor @AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class SendFriendRequest {
    @NotBlank(message = "Thiếu ID người dùng")
    String targetUserId;
}