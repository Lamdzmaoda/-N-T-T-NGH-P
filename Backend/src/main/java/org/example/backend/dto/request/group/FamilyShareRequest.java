package org.example.backend.dto.request.group;

import lombok.*;
import lombok.experimental.FieldDefaults;
import jakarta.validation.constraints.NotBlank;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class FamilyShareRequest {
    @NotBlank(message = "FAMILY_CATEGORY_INVALID")
    String familyCategory;
}