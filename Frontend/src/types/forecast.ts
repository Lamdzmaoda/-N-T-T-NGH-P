import { z } from "zod";

const amount = z.number({ error: "Nhập số tiền hợp lệ" })
  .int("Vui lòng nhập số đồng nguyên").max(999999999999999, "Tối đa 15 chữ số");
export const forecastSchema = (start: string, end: string) => z.object({
  livingCosts: z.boolean(),
  smoothSpikes: z.boolean(),
  savings: z.boolean(),
  receivables: z.boolean(),
  loanIds: z.array(z.string()).max(100, "Chọn tối đa 100 khoản vay"),
  reserve: amount.nonnegative("Dự phòng không được âm"),
  expense: z.object({
    name: z.string().trim().min(1, "Nhập tên khoản chi").max(100, "Tối đa 100 ký tự"),
    date: z.iso.date({ error: "Chọn ngày hợp lệ" })
      .refine(value => value >= start && value <= end, "Chọn ngày trong kỳ dự báo"),
    amount: amount.positive("Số tiền phải lớn hơn 0"),
  }).optional(),
});
export type ForecastOptions = z.infer<ReturnType<typeof forecastSchema>>;
export interface ForecastTotals {
  income: number;
  expense: number;
  closing: number;
  dailyAllowance: number;
  limitingDay: number;
  spendingPool: number;
  firstShortfall?: string | null;
  maxShortfall: number;
}
export interface ForecastDay {
  date: string;
  baseline: number;
  balance: number;
  living: number;
  savings: number;
  entries: { name: string; kind: "RECURRING" | "SIMULATION" | "LOAN" | "RECEIVABLE"; amount: number }[];
}
export interface Forecast {
  start: string;
  end: string;
  opening: number;
  dailyLiving: number;
  historyDays: number;
  livingHistory: {
    from: string; through: string; weighted: boolean; spendingDays: number;
    rawDaily: number; adjustedDaily: number; cap?: number | null;
    spikes: { date: string; amount: number }[];
  };
  outflows: { living: number; recurring: number; loans: number; savings: number; simulation: number };
  baseline: ForecastTotals;
  projected: ForecastTotals;
  days: ForecastDay[];
  loans: {id: string; name: string; remaining: number; dueDate?: string | null; credit: boolean}[];
  notices: string[];
}
