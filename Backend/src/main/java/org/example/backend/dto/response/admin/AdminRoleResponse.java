package org.example.backend.dto.response.admin;

import lombok.*;
import lombok.experimental.FieldDefaults;
import org.example.backend.dto.response.auth.PermissionResponse;

import java.time.LocalDateTime;
import java.util.Set;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class AdminRoleResponse {
    String name;
    String description;
    Set<PermissionResponse> permissions;
    long userCount;
    LocalDateTime create_at;
    LocalDateTime update_at;
}
