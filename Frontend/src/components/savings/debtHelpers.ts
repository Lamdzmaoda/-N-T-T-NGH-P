import type { Debt } from "@/services/debtService";
import type { Receivable } from "@/services/receivableService";

export type Entry = Debt | Receivable;
export const groupLabels = { FRIENDS: "Bạn bè", BANK: "Ngân hàng", CREDIT: "Tín dụng", OTHER: "Khác" };
export type DebtGroup = keyof typeof groupLabels;
export function daysUntil(date: string) {
  const today = new Date();
  return (Date.parse(date.slice(0, 10)) - Date.UTC(today.getFullYear(), today.getMonth(), today.getDate())) / 86400000;
}

export function byDeadline(a: Entry, b: Entry) {
  return Number(b.status === "OVERDUE") - Number(a.status === "OVERDUE")
    || (a.dueDate || "9999").localeCompare(b.dueDate || "9999");
}
