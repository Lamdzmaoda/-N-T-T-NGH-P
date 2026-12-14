package org.example.backend.dto.response.group;

import org.example.backend.enums.GroupSplitMode;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import lombok.*;
import lombok.experimental.FieldDefaults;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class GroupExpenseResponse {
    String id;
    String payerMemberId;
    String payerDisplayName;
    String name;
    LocalDate spentOn;
    BigDecimal amount;
    GroupSplitMode splitMode;
    boolean canVoid;
    boolean deleted;
    String voidedByDisplayName;
    java.time.Instant voidedAt;
    List<GroupExpenseShareResponse> shares;
}