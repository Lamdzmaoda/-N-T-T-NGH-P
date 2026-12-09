package org.example.backend.dto.response.group;
import org.example.backend.entity.group.ExpenseGroupMember.Status;
import lombok.*;
import lombok.experimental.FieldDefaults;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class ExpenseGroupMemberResponse {
    String id;
    String groupId;
    String displayName;
    Status status;
}

