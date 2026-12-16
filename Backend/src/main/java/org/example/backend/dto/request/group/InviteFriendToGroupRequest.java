package org.example.backend.dto.request.group;

import jakarta.validation.constraints.NotBlank;
import lombok.*;
import lombok.experimental.FieldDefaults;

@Data @Builder @NoArgsConstructor @AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class InviteFriendToGroupRequest {
    @NotBlank(message = "Chọn bạn bè để mời vào nhóm")
    String friendUserId;
}