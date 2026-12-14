package org.example.backend.dto.request.blog;

import jakarta.validation.constraints.NotBlank;
import lombok.*;
import lombok.experimental.FieldDefaults;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class AdminBlogStatusRequest {

    @NotBlank(message = "Trạng thái không được để trống")
    String status; // DRAFT | PUBLISHED
}
