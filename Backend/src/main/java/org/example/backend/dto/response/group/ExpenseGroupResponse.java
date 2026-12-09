package org.example.backend.dto.response.group;

import lombok.*;
import lombok.experimental.FieldDefaults;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class ExpenseGroupResponse {
    String id;
    String name;
    String ownerDisplayName;
    boolean owner;
}