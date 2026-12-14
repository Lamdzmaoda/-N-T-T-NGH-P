package org.example.backend.dto.request.group;

import jakarta.validation.constraints.NotNull;
import org.example.backend.enums.GroupSettlementStatus;
import lombok.*;
import lombok.experimental.FieldDefaults;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class GroupSettlementReviewRequest {
    @NotNull(message = "Chọn trạng thái xử lý khoản hoàn trả")
    GroupSettlementStatus status;

    String toWalletId;
}
