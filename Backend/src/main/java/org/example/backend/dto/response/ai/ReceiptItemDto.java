package org.example.backend.dto.response.ai;

import lombok.*;
import lombok.experimental.FieldDefaults;

import java.math.BigDecimal;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class ReceiptItemDto {
    String name;
    BigDecimal amount;
    String suggestedCategoryId;
    String suggestedCategoryName;
}
