package org.example.backend.dto.response.group;

import lombok.*;
import lombok.experimental.FieldDefaults;
import java.math.BigDecimal;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class FamilyMemberTotalResponse {
    boolean archived;
    String memberId;
    String displayName;
    BigDecimal spent;
}