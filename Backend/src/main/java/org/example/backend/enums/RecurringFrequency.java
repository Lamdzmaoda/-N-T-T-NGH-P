package org.example.backend.enums;

public enum RecurringFrequency {
    DAILY,      // Mỗi ngày
    WEEKLY,     // Mỗi tuần
    BIWEEKLY,   // Mỗi 2 tuần
    MONTHLY,    // Mỗi tháng
    QUARTERLY,  // Mỗi quý (3 tháng)
    YEARLY;     // Mỗi năm

    public java.time.LocalDate next(java.time.LocalDate date) {
        return switch (this) {
            case DAILY -> date.plusDays(1);
            case WEEKLY -> date.plusWeeks(1);
            case BIWEEKLY -> date.plusWeeks(2);
            case MONTHLY -> date.plusMonths(1);
            case QUARTERLY -> date.plusMonths(3);
            case YEARLY -> date.plusYears(1);
        };
    }
}
