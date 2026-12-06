package org.example.backend.dto.response.receivable;

import lombok.*;
import lombok.experimental.FieldDefaults;

import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class DebtReceivableDetailResponse {
    DebtReceivableResponse receivable;
    List<DebtReceivableRepaymentResponse> repayments;
}