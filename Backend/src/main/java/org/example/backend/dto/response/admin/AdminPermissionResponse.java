package org.example.backend.dto.response.admin;

import lombok.*;
import lombok.experimental.FieldDefaults;

import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class AdminPermissionResponse {
    String name;
    String description;
    long roleCount;
    LocalDateTime create_at;
    LocalDateTime update_at;
}
