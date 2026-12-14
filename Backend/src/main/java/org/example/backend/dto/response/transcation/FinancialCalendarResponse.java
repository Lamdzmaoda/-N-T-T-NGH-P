package org.example.backend.dto.response.transcation;

import lombok.Builder;
import lombok.Value;
import org.example.backend.enums.RecurringFrequency;
import org.example.backend.enums.TransactionType;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

@Value
@Builder
public class FinancialCalendarResponse {
    LocalDate today;
    List<Day> days;

    public enum Kind { RECURRING, LOAN, RECEIVABLE, SAVING }
    public enum Status { UPCOMING, DUE_TODAY, OVERDUE, COMPLETED }
    public record Event(String id, Kind kind, String name, BigDecimal amount, Status status,
                        TransactionType type, String detail, RecurringFrequency frequency) {}
    public record Day(LocalDate date, BigDecimal income, BigDecimal expense, long bookings,
                      List<Event> events) {}
}
