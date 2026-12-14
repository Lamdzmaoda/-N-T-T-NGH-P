import type { CalendarDay, CalendarEvent, EventKind, EventStatus } from "@/types/financialCalendar";

export const filters = { ALL: "Tất cả", BOOKED: "Đã ghi", UPCOMING: "Sắp tới", OVERDUE: "Quá hạn", COMPLETED: "Hoàn thành" };
export type CalendarFilter = keyof typeof filters;
export const kinds = { RECURRING: "Định kỳ", LOAN: "Phải trả", RECEIVABLE: "Phải thu", SAVING: "Tiết kiệm" };
export const statuses: Record<EventStatus, string> = {
  DUE_TODAY: "Đến hạn hôm nay", UPCOMING: "Sắp tới", OVERDUE: "Quá hạn", COMPLETED: "Hoàn thành",
};
export const frequencies = {
  DAILY: "Hằng ngày", WEEKLY: "Hằng tuần", BIWEEKLY: "Hai tuần một lần",
  MONTHLY: "Hằng tháng", QUARTERLY: "Hằng quý", YEARLY: "Hằng năm",
};
export const money = (n: number) => n.toLocaleString("vi-VN", { maximumFractionDigits: 4 }) + " ₫";
export const shortMoney = new Intl.NumberFormat("vi-VN", { notation: "compact", maximumFractionDigits: 1 });
export const labelDate = (date: string) => date.split("-").reverse().join("/");
export function localToday() {
  const date = new Date();
  return [String(date.getFullYear()), String(date.getMonth()+1).padStart(2,"0"), String(date.getDate()).padStart(2,"0")].join("-");
}
export function nextMonth(month: string, step: number) {
  const [year, index] = month.split("-").map(Number);
  const next = new Date(year, index - 1 + step, 1);
  return String(next.getFullYear()) + "-" + String(next.getMonth() + 1).padStart(2, "0");
}

export function visibleDays(days: CalendarDay[], filter: CalendarFilter, kind: EventKind | "ALL") {
  const booked = kind === "ALL" && (filter === "ALL" || filter === "BOOKED");
  return days.map(day => ({
    ...day,
    bookings: booked ? day.bookings : 0,
    income: booked ? day.income : 0,
    expense: booked ? day.expense : 0,
    events: day.events.filter(event => (kind === "ALL" || event.kind === kind)
      && (filter === "ALL" || event.status === filter || (filter === "UPCOMING" && event.status === "DUE_TODAY"))),
  }));
}

export function statusLabel(event: CalendarEvent) {
  if (event.status !== "COMPLETED") return statuses[event.status];
  if (event.kind === "LOAN") return "Đã thanh toán";
  if (event.kind === "RECEIVABLE") return "Đã thu đủ";
  return "Đã đạt mục tiêu";
}
