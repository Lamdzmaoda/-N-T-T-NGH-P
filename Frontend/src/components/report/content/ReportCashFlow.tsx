import { useId } from "react";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Button } from "@/components/ui/button";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import type { DashboardSummaryResponse } from "@/types/analytics";
import type { FinancialCalendar } from "@/types/financialCalendar";
import "./report-cash-flow.css";

type Period = {
  month: number;
  year: number;
  summary: DashboardSummaryResponse;
  calendar: { data?: FinancialCalendar; loading: boolean; error?: string };
};
const series = [
  { key: "income", label: "Thu nhập", color: "var(--flow-income, #089e78)" },
  { key: "expense", label: "Chi tiêu", color: "var(--flow-expense, #ed425e)" },
] as const;
const number = new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 1 });
const money = new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" });
const signed = new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND", signDisplay: "exceptZero" });

function tick(value: number) {
  if (value >= 1e9) return number.format(value / 1e9) + " tỷ";
  if (value >= 1e6) return number.format(value / 1e6) + " tr";
  if (value >= 1000) return number.format(value / 1000) + "k";
  return number.format(value);
}

function getPlot({ calendar, month, year, summary }: Period, daily: boolean) {
  const { data } = calendar;
  if (!data) return { message: calendar.loading ? "Đang tải biểu đồ…" : "Không thể tải số liệu theo ngày." };
  const { days, today } = data;
  let totalIncome = 0, totalExpense = 0;
  const points = days.map(({ income, expense, date }) => {
    totalIncome += income;
    totalExpense += expense;
    return { day: Number(date.slice(8, 10)), income: daily ? income : totalIncome, expense: daily ? expense : totalExpense };
  });
  if (points.length !== new Date(year, month, 0).getDate() ||
    Math.round(totalIncome) !== Math.round(summary.totalIncome) ||
    Math.round(totalExpense) !== Math.round(summary.totalExpense)) {
    return { message: "Số liệu theo ngày chưa khớp với tổng tháng. Hãy tải lại báo cáo." };
  }
  if (!totalIncome && !totalExpense) return { message: "Kỳ này chưa phát sinh thu chi." };
  // Không kéo đường ngang qua các ngày chưa diễn ra nếu chưa có bút toán.
  const last = days.findLastIndex(day => day.date <= today || day.income || day.expense);
  return { points: points.map((point, i) => i <= last ? point : { day: point.day, income: null, expense: null }) };
}

function MonthChart({ period, plot, daily, syncId, ticks, primary }: {
  period: Period; plot: ReturnType<typeof getPlot>; daily: boolean; syncId: string; ticks: number[]; primary: boolean;
}) {
  const id = useId();
  const reduced = useReducedMotion();
  const { month, year, summary } = period;
  const length = plot.points?.length ?? 0;
  return (
    <article className="min-w-0 rounded-2xl border border-border bg-card px-4 pt-4 sm:px-5 sm:pt-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-lg font-semibold">Tháng {month}/{year}</h3>
        <span className={`rounded-md px-2.5 py-1 text-xs ${primary ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground"}`}>
          {primary ? "Kỳ báo cáo" : "Kỳ đối chiếu"}
        </span>
      </div>
      <div className="flow-totals my-4 flex flex-wrap gap-y-2">
        {series.map(({ key, color }) => {
          const value = key === "income" ? summary.totalIncome : summary.totalExpense;
          return <div key={key} className="min-w-0">
            <p className="text-xs text-muted-foreground">{key === "income" ? "Tổng thu" : "Tổng chi"}</p>
            <p className="mt-1 text-base font-bold wrap-anywhere sm:text-xl" style={{ color }}>
              {money.format(value)}
            </p>
          </div>;
        })}
      </div>
      <div className="h-52 min-w-0 xl:h-64">
        {plot.points ? (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={plot.points} syncId={syncId} syncMethod="value" margin={{ top: 12, right: 12, left: 0, bottom: 0 }}>
              <defs>{series.map(({ key, color }) => (
                <linearGradient key={key} id={id + key} x1="0" y1="0" x2="0" y2="1">
                  <stop stopColor={color} stopOpacity={0.17} />
                  <stop offset="100%" stopColor={color} stopOpacity={0} />
                </linearGradient>
              ))}</defs>
              <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="4 5" />
              <XAxis dataKey="day" ticks={[1, 5, 10, 15, 20, 25, length]} tickFormatter={v => String(v).padStart(2, "0")}
                tick={{ fill: "var(--muted-foreground)", fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis width={54} domain={[0, ticks[5]]} ticks={ticks} tickFormatter={tick}
                tick={{ fill: "var(--muted-foreground)", fontSize: 11 }} axisLine={false} tickLine={false} />
              <Tooltip isAnimationActive={false} cursor={{ stroke: "var(--muted-foreground)", strokeDasharray: "4 4" }}
                content={({ active, label }) => {
                  const point = plot.points?.[Number(label) - 1];
                  if (!active || point?.income == null || point.expense == null) return null;
                  return <div className="rounded-lg border border-border bg-popover p-3 text-xs leading-5 text-popover-foreground shadow-lg">
                    <strong>{daily ? "Ngày" : "Đến ngày"} {point.day}/{month}</strong>
                    <p style={{ color: series[0].color }}>Thu {money.format(point.income)}</p>
                    <p style={{ color: series[1].color }}>Chi {money.format(point.expense)}</p>
                    <p>Thu − chi {signed.format(point.income - point.expense)}</p>
                  </div>;
                }} />
              {series.map(({ key, label, color }) => (
                <Area key={key} dataKey={key} name={label} type="linear" stroke={color} strokeWidth={2.5}
                  fill={`url(#${id + key})`} fillOpacity={1} activeDot={{ r: 4 }}
                  dot={({ cx, cy, index }) => {
                    if (cy == null || cx == null || ((index + 1) % 5 && index !== length - 1 && plot.points?.[index + 1]?.income != null)) return <g key={index} />;
                    return key === "income" ? <circle key={index} cx={cx} cy={cy} fill={color} r={3} />
                      : <rect key={index} x={cx - 3} y={cy - 3} width={6} height={6} rx={1} fill={color} />;
                  }} isAnimationActive={!reduced} animationDuration={350} />
              ))}
            </AreaChart>
          </ResponsiveContainer>
        ) : <p role="status" className="grid h-full place-items-center text-center text-sm text-muted-foreground">{plot.message}</p>}
      </div>
      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-border py-3 text-sm font-medium">
        Thu − chi
        <strong className="text-lg wrap-anywhere" style={{ color: summary.totalSavings < 0 ? series[1].color : series[0].color }}>
          {signed.format(summary.totalSavings)}
        </strong>
      </div>
    </article>
  );
}

export function ReportCashFlow({ periods, daily, setDaily }: {
  periods: [Period, Period]; daily: boolean; setDaily: (daily: boolean) => void;
}) {
  const syncId = useId();
  const plots = periods.map(period => getPlot(period, daily));
  const max = Math.max(1, ...plots.flatMap(plot => plot.points?.map(p => Math.max(p.income ?? 0, p.expense ?? 0)) ?? []));
  const unit = Math.max(1, 10 ** Math.floor(Math.log10(max / 5)));
  const step = Math.ceil(max / (5 * unit)) * unit;
  const ticks = Array.from({ length: 6 }, (_, i) => i * step);
  return (
    <section className="report-cash-flow min-w-0 space-y-3 tabular-nums">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-x-6 gap-y-1">
          <h2 className="text-lg font-semibold">So sánh thu chi</h2>
          <div className="flex gap-4 text-xs text-muted-foreground">
            {series.map(({ key, label, color }) => <span key={key} className="flex items-center gap-2">
              <span aria-hidden className="grid h-0.5 w-5 place-content-center bg-current" style={{ color }}>
                <span className={`size-1.5 bg-current ${key === "income" ? "rounded-full" : ""}`} />
              </span>{label}
            </span>)}
          </div>
        </div>
        <div role="group" aria-label="Cách xem thu chi" className="flex gap-1 rounded-xl border border-border bg-card p-1">
          {["Lũy kế", "Từng ngày"].map((label, i) =>
            <Button key={label} size="sm" className="h-8 rounded-lg px-3" aria-pressed={daily === Boolean(i)}
              variant={daily === Boolean(i) ? "default" : "ghost"} onClick={() => setDaily(Boolean(i))}>{label}</Button>)}
        </div>
      </div>
      <div className="flow-charts grid min-w-0 gap-4">
        {periods.map((period, i) => <MonthChart key={i} primary={!i} period={period} plot={plots[i]} ticks={ticks} syncId={syncId} daily={daily} />)}
      </div>
      <div className="flow-deltas grid gap-3 rounded-2xl border border-border bg-card p-4">
        <div><h3 className="font-semibold">Chênh lệch hai kỳ</h3>
          <p className="text-xs text-muted-foreground">{periods.map(p => p.month + "/" + p.year).join(" so với ")}</p>
        </div>
        {(["totalIncome", "totalExpense", "totalSavings"] as const).map((key, i) => {
          const diff = periods[0].summary[key] - periods[1].summary[key];
          const good = key === "totalExpense" ? diff < 0 : diff > 0;
          return <div key={key} className="flex flex-wrap items-center justify-between gap-1">
            <p className="text-xs text-muted-foreground">{series[i]?.label ?? "Thu − chi"}</p>
            <strong className="wrap-anywhere" style={{ color: !diff ? undefined : series[good ? 0 : 1].color }}>{signed.format(diff)}</strong>
          </div>;
        })}
      </div>
    </section>
  );
}
