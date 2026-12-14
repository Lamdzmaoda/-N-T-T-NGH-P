package org.example.backend.dto.request.group;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.*;
import lombok.experimental.FieldDefaults;
import org.example.backend.enums.ExpenseGroupType;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class ExpenseGroupRequest {
    @NotBlank(message = "Tên nhóm không được để trống")
    @Size(max = 120, message = "Tên nhóm tối đa 120 ký tự")
    String name;
    ExpenseGroupType groupType;
}