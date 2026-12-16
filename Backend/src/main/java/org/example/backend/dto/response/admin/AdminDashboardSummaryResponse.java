package org.example.backend.dto.response.admin;

import lombok.*;
import lombok.experimental.FieldDefaults;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class AdminDashboardSummaryResponse {
    long totalUsers;
    long activeUsers;
    long lockedUsers;
    long unverifiedUsers;
    long newUsersThisMonth;

    long totalWallets;
    long activeWallets;
    BigDecimal totalWalletBalance;

    long totalTransactions;
    long transactionsThisMonth;
    BigDecimal incomeThisMonth;
    BigDecimal expenseThisMonth;

    long defaultCategories;
    long activeDefaultCategories;

    long totalGroups;

    LocalDateTime generatedAt;
}