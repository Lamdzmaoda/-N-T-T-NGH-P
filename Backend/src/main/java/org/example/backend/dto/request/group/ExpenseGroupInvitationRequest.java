package org.example.backend.dto.request.group;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import lombok.*;
import lombok.experimental.FieldDefaults;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class ExpenseGroupInvitationRequest {
    @NotBlank(message = "Vui lòng nhập mã mời")
    @Pattern(regexp = "[A-Za-z0-9_-]{43}", message = "Mã mời không hợp lệ")
    String token;
}