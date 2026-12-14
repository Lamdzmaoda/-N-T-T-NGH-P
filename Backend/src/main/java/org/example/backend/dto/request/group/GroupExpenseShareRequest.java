package org.example.backend.dto.request.group;

import jakarta.validation.constraints.NotBlank;
import java.math.BigDecimal;

import lombok.*;
import lombok.experimental.FieldDefaults;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class GroupExpenseShareRequest {
    @NotBlank(message = "Thiếu ID thành viên được chia")
    String memberId;
    BigDecimal amount;
}