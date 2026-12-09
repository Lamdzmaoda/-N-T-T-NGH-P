package org.example.backend.dto.response.group;

import java.util.List;

import lombok.*;
import lombok.experimental.FieldDefaults;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class GroupBalancesResponse {
    List<GroupBalanceResponse> balances;
    List<GroupSuggestedPaymentResponse> suggestions;
}