package org.example.backend.dto.response.group;

import java.math.BigDecimal;
import lombok.*;
import lombok.experimental.FieldDefaults;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class GroupBalanceResponse {
    String memberId;
    String userId;
    String displayName;
    String avatarUrl;
    BigDecimal paidAmount;
    BigDecimal shareAmount;
    BigDecimal sentAmount;
    BigDecimal receivedAmount;
    BigDecimal pendingSentAmount;
    BigDecimal pendingReceivedAmount;
    BigDecimal netAmount;
}