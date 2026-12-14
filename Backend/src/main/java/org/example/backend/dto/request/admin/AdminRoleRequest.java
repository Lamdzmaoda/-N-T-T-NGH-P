package org.example.backend.dto.request.admin;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.*;
import lombok.experimental.FieldDefaults;

import java.util.Set;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class AdminRoleRequest {

    @NotBlank(message = "Tên vai trò không được để trống")
    @Size(max = 50, message = "Tên vai trò tối đa 50 ký tự")
    @Pattern(regexp = "^[A-Za-z][A-Za-z0-9_]*$",
            message = "Tên vai trò chỉ gồm chữ cái, số và dấu gạch dưới")
    String name;

    @Size(max = 255, message = "Mô tả tối đa 255 ký tự")
    String description;

    Set<String> permissions;
}
