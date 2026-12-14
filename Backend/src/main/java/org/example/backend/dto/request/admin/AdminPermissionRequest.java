package org.example.backend.dto.request.admin;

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
public class AdminPermissionRequest {

    @NotBlank(message = "Tên quyền không được để trống")
    @Size(max = 100, message = "Tên quyền tối đa 100 ký tự")
    @Pattern(regexp = "^[A-Za-z][A-Za-z0-9_]*$",
            message = "Tên quyền chỉ gồm chữ cái, số và dấu gạch dưới")
    String name;

    @Size(max = 255, message = "Mô tả tối đa 255 ký tự")
    String description;
}
