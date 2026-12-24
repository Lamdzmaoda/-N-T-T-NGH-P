package org.example.backend.dto.request.auth;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.*;
import lombok.experimental.FieldDefaults;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class ChangePasswordRequest {
    @NotBlank(message = "PASSWORD_REQUIRED")
    String oldPassword;
    @NotBlank(message = "PASSWORD_REQUIRED")
    @Size(min = 8, message = "PASSWORD_INVALID")
    @Pattern(regexp = "^(?=.*[0-9])(?=.*[^A-Za-z0-9\\s]).{8,}$", message = "PASSWORD_WEAK")
    String newPassword;
    String confirmPassword; // Tùy chọn: dùng để đối chiếu tránh người dùng gõ nhầm
}
