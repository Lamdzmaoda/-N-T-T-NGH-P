package org.example.backend.dto.request.admin;

import jakarta.validation.constraints.Size;
import lombok.*;
import lombok.experimental.FieldDefaults;

import java.util.Set;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class AdminRoleUpdateRequest {

    @Size(max = 255, message = "Mô tả tối đa 255 ký tự")
    String description;

    // null = giữ nguyên danh sách quyền
    Set<String> permissions;
}
