package org.example.backend.repository.group;

import java.math.BigDecimal;

public interface GroupMemberAmount {
    String getMemberId();
    BigDecimal getAmount();
}