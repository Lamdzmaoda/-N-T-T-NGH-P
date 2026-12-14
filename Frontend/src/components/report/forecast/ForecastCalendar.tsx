import { useState } from "react";
import { CalendarDays, List } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { ForecastDay } from "@/types/forecast";
import { cn } from "@/lib/utils";
import { dateLabel, entryLabel, money, shortDate } from "./format";

function Entries({ day }: { day: ForecastDay }) {
  return day.entries.map((entry, i) => <div key={i} className="flex items-center gap-3 py-3 text-sm">
    <time className="shrink-0 tabular-nums text-muted-foreground" dateTime={day.date}>{shortDate(day.date)}</time>
    <div className="min-w-0 flex-1">
      <p className="break-words font-medium">{entry.name}</p>
      <p className="text-xs text-muted-foreground">{entryLabel[entry.kind]}</p>
    </div>
    <span className={cn("font-semibold tabular-nums", entry.amount > 0 ? "text-success" : "text-foreground")}>
      {entry.amount > 0 ? "+" : ""}{money(entry.amount)}
    </span>
  </div>);
}

export function ForecastCalendar({ days }: { days: ForecastDay[] }) {
  const [calendar, setCalendar] = useState(false);
  const months = [...new Set(days.map(d => d.date.slice(0, 7)))];
  const [selected, setSelected] = useState(days.find(d => d.entries.length)?.date ?? days[0].date);
  const current = days.find(d => d.date === selected) ?? days[0];
  const month = current.date.slice(0, 7);
  const visible = days.filter(d => d.date.startsWith(month));
  const offset = (new Date(visible[0].date + "T12:00:00").getDay() + 6) % 7;
  return <section className="space-y-4 rounded-xl border border-border bg-card p-4 sm:p-5">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h2 className="font-semibold">Lịch thu chi dự kiến</h2>
      <div className="flex gap-1">
        <Button size="sm" variant={calendar ? "ghost" : "secondary"} aria-pressed={!calendar} onClick={() => setCalendar(false)}><List />Danh sách</Button>
        <Button size="sm" variant={calendar ? "secondary" : "ghost"} aria-pressed={calendar} onClick={() => setCalendar(true)}><CalendarDays />Lịch</Button>
      </div>
    </div>
    {calendar ? <div className="grid gap-5 lg:grid-cols-2">
      <div className="space-y-3">
        <div className="flex flex-wrap gap-1">{months.map(m =>
          <Button key={m} size="sm" variant={m === month ? "secondary" : "ghost"}
            onClick={() => setSelected(days.find(d => d.date.startsWith(m))!.date)}>{m.split("-").reverse().join("/")}</Button>)}</div>
        <div className="grid grid-cols-7 gap-1 text-center text-xs">
          {["T2","T3","T4","T5","T6","T7","CN"].map(w => <span className="pb-1 text-muted-foreground" key={w}>{w}</span>)}
          {visible.map((d,i) => <button key={d.date} type="button" style={i === 0 ? {gridColumnStart: offset + 1} : undefined}
            className={cn("grid min-h-11 place-content-center gap-1 rounded-md text-sm tabular-nums hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring",
              d.balance < 0 && "bg-destructive/10 text-destructive",
              current.date === d.date && "ring-2 ring-inset ring-primary")}
            aria-label={dateLabel(d.date) + ", số dư " + money(d.balance) + ", " + d.entries.length + " sự kiện"}
            aria-pressed={d.date === current.date} onClick={() => setSelected(d.date)}>
            {Number(d.date.slice(-2))}
            <span className={cn("mx-auto size-1.5 rounded-full", d.entries.length ? "bg-primary" : "bg-transparent")} />
          </button>)}
        </div>
        <p className="text-xs text-muted-foreground">Dấu chấm chỉ ngày có sự kiện. Nền đỏ chỉ ngày dự kiến âm tiền.</p>
      </div>
      <div className="min-w-0 rounded-lg bg-muted/40 p-4 text-sm" aria-live="polite">
        <p className="text-muted-foreground">Số dư cuối ngày {dateLabel(current.date)}</p>
        <p className={cn("mb-2 text-xl font-bold",current.balance < 0 && "text-destructive")}>{money(current.balance)}</p>
        <Entries day={current} />
        {!current.entries.length && <p className="py-2 text-muted-foreground">Không có sự kiện riêng trong ngày.</p>}
        <p className="mt-2 border-t border-border pt-3">Sinh hoạt ước tính · {money(current.living)}</p>
        <p className="mt-2">Dành cho tiết kiệm · {money(current.savings)}</p>
      </div>
    </div> : <>
      <p className="text-xs text-muted-foreground">Chọn Lịch để xem số dư, chi sinh hoạt và tiết kiệm của từng ngày.</p>
      <div className="max-h-80 divide-y divide-border overflow-y-auto pr-1">
        {days.some(d => d.entries.length) ? days.map(d => <Entries key={d.date} day={d} />)
          : <p className="py-5 text-sm text-muted-foreground">Chưa có giao dịch theo lịch hoặc khoản đến hạn được chọn trong kỳ.</p>}
      </div>
    </>}
  </section>;
}
