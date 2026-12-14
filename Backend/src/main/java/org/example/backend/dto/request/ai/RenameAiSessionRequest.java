package org.example.backend.dto.request.ai;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.*;
import lombok.experimental.FieldDefaults;

@Data
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class RenameAiSessionRequest {
    @NotBlank(message = "Tiêu đề phiên trò chuyện không được để trống")
    @Size(max = 120, message = "Tiêu đề tối đa 120 ký tự")
    String title;
}