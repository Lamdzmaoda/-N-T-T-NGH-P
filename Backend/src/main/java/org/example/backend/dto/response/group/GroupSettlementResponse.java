package org.example.backend.dto.response.group;

import org.example.backend.enums.GroupSettlementStatus;
import java.math.BigDecimal;
import java.time.Instant;
import lombok.*;
import lombok.experimental.FieldDefaults;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class GroupSettlementResponse {
    String id;
    String fromMemberId;
    String fromDisplayName;
    String toMemberId;
    String toDisplayName;
    BigDecimal amount;
    GroupSettlementStatus status;
    Instant createdAt;
    Instant reviewedAt;
    String fromWalletId;
    String toWalletId;
    String vietQrUrl;
}