package org.example.backend.dto.response.group;

import lombok.*;
import lombok.experimental.FieldDefaults;
import org.example.backend.enums.FamilyCategory;
import java.time.Instant;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class FamilyShareResponse {
    boolean archived;
    boolean shared;
    String shareId;
    FamilyCategory familyCategory;
    Instant sharedAt;
}