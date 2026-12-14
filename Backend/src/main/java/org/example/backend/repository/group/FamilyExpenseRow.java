package org.example.backend.repository.group;

import org.example.backend.enums.FamilyCategory;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public interface FamilyExpenseRow {
    boolean getArchived();
    String getShareId();
    String getMemberId();
    String getDisplayName();
    FamilyCategory getFamilyCategory();
    BigDecimal getAmount();
    LocalDateTime getTransactionDate();
}