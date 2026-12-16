package org.example.backend.dto.request.contact;

import jakarta.validation.constraints.Size;
import lombok.*;
import lombok.experimental.FieldDefaults;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class AdminContactUpdateRequest {

    // NEW / READ / REPLIED / ARCHIVED
    String status;

    @Size(max = 5000, message = "Ghi chú tối đa 5000 ký tự")
    String adminNote;
}
