package org.example.backend.dto.response.group;

import lombok.*;
import lombok.experimental.FieldDefaults;
import org.example.backend.enums.ExpenseGroupType;

import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class ExpenseGroupResponse {
    String id;
    String name;
    ExpenseGroupType groupType;
    String ownerDisplayName;
    boolean owner;
    List<String> invitedUserIds;
    String myBankName;
    String myBankAccount;
    String myBankAccountName;
}