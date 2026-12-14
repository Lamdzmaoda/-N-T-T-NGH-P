import type { TransactionType } from "./transaction";
import type { RecurringFrequency } from "./recurring";

export type EventKind = "RECURRING" | "LOAN" | "RECEIVABLE" | "SAVING";
export type EventStatus = "UPCOMING" | "DUE_TODAY" | "OVERDUE" | "COMPLETED";

export interface CalendarEvent {
  id: string;
  name: string;
  amount: number;
  kind: EventKind;
  status: EventStatus;
  type?: TransactionType | null;
  detail?: string | null;
  frequency?: RecurringFrequency | null;
}
export interface CalendarDay {
  date: string;
  income: number;
  expense: number;
  bookings: number;
  events: CalendarEvent[];
}
export interface FinancialCalendar {
  today: string;
  days: CalendarDay[];
}
