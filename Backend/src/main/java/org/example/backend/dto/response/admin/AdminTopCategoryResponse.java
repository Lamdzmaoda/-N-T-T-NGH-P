package org.example.backend.dto.response.admin;

import lombok.*;
import lombok.experimental.FieldDefaults;

import java.math.BigDecimal;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class AdminTopCategoryResponse {
    String categoryId;
    String categoryName;
    String categoryType;
    BigDecimal amount;
    long transactionCount;
}