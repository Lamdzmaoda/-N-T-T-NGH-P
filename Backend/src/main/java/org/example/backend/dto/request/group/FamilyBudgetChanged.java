package org.example.backend.dto.request.group;

import org.example.backend.enums.FamilyCategory;
import java.time.YearMonth;

public record FamilyBudgetChanged(
        String groupId,
        YearMonth month,
        FamilyCategory category
) {}