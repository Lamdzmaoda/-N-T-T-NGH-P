package org.example.backend.dto.request.admin;

import jakarta.validation.constraints.NotNull;
import lombok.*;
import lombok.experimental.FieldDefaults;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class AdminUserStatusRequest {
    @NotNull(message = "Trạng thái tài khoản không được để trống")
    Boolean active;
}