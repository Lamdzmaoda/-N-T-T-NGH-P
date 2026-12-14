package org.example.backend.dto.request.group;

import jakarta.validation.constraints.NotNull;
import org.example.backend.enums.ExpenseGroupReviewDecision;
import lombok.*;
import lombok.experimental.FieldDefaults;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class ExpenseGroupReviewRequest {
    @NotNull(message = "Vui lòng chọn quyết định xét duyệt")
    ExpenseGroupReviewDecision decision;
}
