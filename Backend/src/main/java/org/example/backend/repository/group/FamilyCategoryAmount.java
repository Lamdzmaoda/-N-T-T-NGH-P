package org.example.backend.repository.group;

import org.example.backend.enums.FamilyCategory;

import java.math.BigDecimal;

public interface FamilyCategoryAmount {
    FamilyCategory getFamilyCategory();
    BigDecimal getAmount();
}
