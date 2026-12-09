package org.example.backend.dto.response.group;

import java.math.BigDecimal;

import lombok.*;
import lombok.experimental.FieldDefaults;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class GroupExpenseShareResponse {
    String memberId;
    BigDecimal amount;
}