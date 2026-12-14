package org.example.backend.dto.response.group;

import lombok.*;
import lombok.experimental.FieldDefaults;
import org.example.backend.enums.FamilyCategory;
import java.math.BigDecimal;
import java.time.LocalDate;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class FamilyExpenseResponse {
    boolean archived;
    String shareId;
    String memberId;
    String displayName;
    FamilyCategory familyCategory;
    BigDecimal amount;
    LocalDate spentOn;
}