import { useEffect, useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { getErrorMessage } from "@/lib/errorHandler";
import { transactionService } from "@/services/transactionService";
import type { Transaction } from "@/types/transaction";
import type { CalendarDay, EventKind, FinancialCalendar } from "@/types/financialCalendar";
import { CalendarDayPanel } from "./CalendarDayPanel";
import { filters, kinds, labelDate, localToday, money, nextMonth, shortMoney, visibleDays, type CalendarFilter } from "./calendarModel";

const weekdays = ["T2", "T3", "T4", "T5", "T6", "T7", "CN"];
const hasItems = (day: CalendarDay) => day.bookings > 0 || day.events.length > 0;

function DayButton({ day, current, today, choose }: {
  day: CalendarDay; current: boolean; today: boolean; choose: () => void;
}) {
  const overdue = day.events.some(e => e.status === "OVERDUE");
  const due = day.events.some(e => e.status === "DUE_TODAY" || e.status === "UPCOMING");
  return <button type="button" aria-current={today ? "date" : undefined} aria-pressed={current} onClick={choose}
    aria-label={`${labelDate(day.date)}, ${day.bookings} giao dịch, ${day.events.length} sự kiện${overdue ? ", quá hạn" : ""}`}
    className={cn("flex min-h-12 min-w-0 flex-col items-center gap-1 border-b border-r border-border p-1 text-xs hover:bg-muted focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring sm:min-h-20 sm:items-start sm:p-2",
      current && "bg-primary/5 ring-2 ring-inset ring-primary")}>
    <span className="flex w-full items-center justify-center gap-1 sm:justify-between">
      <span className={cn("grid size-6 place-items-center rounded-full font-semibold", today && "bg-primary text-primary-foreground")}>
        {Number(day.date.slice(8))}
      </span>
      {day.events.length > 0 && <span className={cn("hidden rounded px-1 font-medium sm:inline",
        overdue ? "bg-destructive/10 text-destructive" : due ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground")}>
        {overdue ? "! " : ""}{day.events.length}
      </span>}
    </span>
    {day.income > 0 && <span className="hidden max-w-full truncate font-medium text-success sm:block">+{shortMoney.format(day.income)}</span>}
    {day.expense > 0 && <span className="hidden max-w-full truncate font-medium text-destructive sm:block">−{shortMoney.format(day.expense)}</span>}
    {day.bookings > 0 && !day.income && !day.expense && <span className="hidden text-muted-foreground sm:block">Chuyển</span>}
    <span className="flex gap-1 sm:hidden">
      {day.bookings > 0 && <span className="size-1.5 rounded-full bg-foreground" />}
      {day.events.length > 0 && <span className={cn("size-1.5 rounded-full bg-primary", overdue && "bg-destructive")} />}
    </span>
  </button>;
}

export function TransactionCalendar({ onViewDetail, revision, onAdd }: {
  onViewDetail: (tx: Transaction) => void; revision: unknown; onAdd: (date: string) => void;
}) {
  const [month, setMonth] = useState(() => localToday().slice(0, 7));
  const [selected, setSelected] = useState<string>();
  const [filter, setFilter] = useState<CalendarFilter>("ALL");
  const [kind, setKind] = useState<EventKind | "ALL">("ALL");
  const [retry, setRetry] = useState(0);
  const [result, setResult] = useState<{ key: string; revision: unknown; data?: FinancialCalendar; error?: string }>();
  const key = month + "/" + retry;
  useEffect(() => {
    const controller = new AbortController();
    transactionService.calendar(month, controller.signal)
      .then(data => { if (!controller.signal.aborted) setResult({ key, revision, data }); })
      .catch(error => {
        if (!controller.signal.aborted) setResult({ key, revision, error: getErrorMessage(error, "Không tải được lịch tài chính.") });
      });
    return () => controller.abort();
  }, [key, revision, month]);
  useEffect(() => {
    const reload = () => setRetry(n => n + 1);
    window.addEventListener("focus", reload);
    return () => window.removeEventListener("focus", reload);
  }, []);
  const loaded = result?.key === key && result.revision === revision;
  const data = loaded ? result.data : undefined;
  const days = useMemo(() => visibleDays(data?.days ?? [], filter, kind), [data, filter, kind]);
  const current = days.find(d => d.date === selected)
    ?? (filter === "ALL" && kind === "ALL" ? days.find(d => d.date === data?.today) : undefined)
    ?? days.find(hasItems) ?? days[0];
  const offset = (new Date(month + "-01T12:00:00").getDay() + 6) % 7;
  const all = data?.days ?? [];
  const events = all.flatMap(d => d.events);
  const totals = [
    ["Thu đã ghi", money(all.reduce((sum, d) => sum + d.income, 0))],
    ["Chi đã ghi", money(all.reduce((sum, d) => sum + d.expense, 0))],
    ["Hôm nay và sắp tới", events.filter(e => e.status === "DUE_TODAY" || e.status === "UPCOMING").length],
    ["Quá hạn", events.filter(e => e.status === "OVERDUE").length],
  ] as const;
  function move(step: number) {
    setMonth(nextMonth(month, step));
    setSelected(undefined);
  }
  function today() {
    const date = data?.today ?? localToday();
    setMonth(date.slice(0,7));
    setSelected(date);
    setFilter("ALL");
    setKind("ALL");
  }
  return <section aria-label="Lịch tài chính" className="flex min-h-0 flex-1 flex-col gap-3">
    <header className="flex shrink-0 flex-wrap items-center justify-between gap-2">
      <div className="flex items-center gap-1">
        <Button size="icon" variant="outline" aria-label="Tháng trước" disabled={month === "1000-01"} onClick={() => move(-1)}><ChevronLeft /></Button>
        <h2 className="px-1 text-sm font-semibold tabular-nums">Tháng {month.slice(5)}/{month.slice(0,4)}</h2>
        <Button size="icon" variant="outline" aria-label="Tháng sau" disabled={month === "9998-12"} onClick={() => move(1)}><ChevronRight /></Button>
        <Button variant="ghost" size="sm" onClick={today}>Hôm nay</Button>
        <Button size="icon" variant="ghost" aria-label="Tải lại lịch" onClick={() => setRetry(n => n + 1)}><RefreshCw /></Button>
      </div>
      <div className="flex flex-wrap gap-2">
        <select aria-label="Trạng thái" className="h-9 rounded-md border border-input bg-card px-2 text-sm" value={filter}
          onChange={e => {
            const value = e.target.value as CalendarFilter;
            setFilter(value);
            if (value === "BOOKED") setKind("ALL");
            setSelected(undefined);
          }}>
          {Object.entries(filters).map(([value,label]) => <option key={value} value={value}
            disabled={value === "COMPLETED" && kind === "RECURRING"}>{label}</option>)}
        </select>
        <select aria-label="Loại sự kiện" className="h-9 rounded-md border border-input bg-card px-2 text-sm" value={kind}
          onChange={e => {
            setKind(e.target.value as EventKind | "ALL");
            if (filter === "BOOKED" || (filter === "COMPLETED" && e.target.value === "RECURRING")) setFilter("ALL");
            setSelected(undefined);
          }}>
          <option value="ALL">Mọi loại</option>
          {Object.entries(kinds).map(([value,label]) => <option key={value} value={value}>{label}</option>)}
        </select>
      </div>
    </header>
    {!loaded ? <p role="status" className="py-10 text-center text-muted-foreground">Đang tải lịch…</p>
      : !data || !current ? <p role="alert" className="text-sm text-destructive">{result.error ?? "Không có dữ liệu lịch."}</p>
      : <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto lg:overflow-hidden">
        <dl aria-label="Tổng tháng trước khi lọc" className="grid shrink-0 grid-cols-2 gap-3 rounded-xl border border-border bg-card p-3 sm:grid-cols-4">
          {totals.map(([title,value]) => <div key={title} className="min-w-0">
            <dt className="text-xs text-muted-foreground">{title} · T{month.slice(5)}</dt>
            <dd className={cn("mt-1 break-words font-semibold tabular-nums", title === "Thu đã ghi" && "text-success",
              (title === "Chi đã ghi" || (title === "Quá hạn" && value !== 0)) && "text-destructive")}>{value}</dd>
          </div>)}
        </dl>
        <div className="grid gap-3 lg:min-h-0 lg:flex-1 lg:grid-cols-3 lg:grid-rows-1">
          <div className="min-w-0 overflow-y-auto rounded-xl border border-border bg-card p-2 sm:p-3 lg:col-span-2">
            <div className="grid grid-cols-7 rounded-t-lg bg-muted text-center text-xs text-muted-foreground">
              {weekdays.map(day => <div key={day} className="py-2 font-medium">{day}</div>)}
            </div>
            <div className="grid grid-cols-7 border-l border-t border-border">
              {Array.from({length: offset}, (_, i) => <div key={i} className="border-b border-r border-border bg-muted/30" />)}
              {days.map(day => <DayButton key={day.date} day={day} current={day === current}
                today={day.date === data.today} choose={() => setSelected(day.date)} />)}
            </div>
            <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
              <span className="hidden sm:inline">Số tiền là thu chi đã ghi. Ô có số nhỏ là ngày có sự kiện, dấu ! chỉ quá hạn.</span>
              <span className="sm:hidden">Chấm đen hoặc trắng là giao dịch đã ghi. Chấm màu là sự kiện, màu đỏ chỉ quá hạn.</span>
              {" "}Tổng tháng chỉ tính giao dịch đã ghi, trước khi lọc. Sự kiện và hạn thanh toán chỉ dùng để nhắc.
            </p>
            {!days.some(hasItems) && <p role="status" className="mt-2 text-sm">Không có mục phù hợp trong tháng.</p>}
          </div>
          <CalendarDayPanel day={current} onAdd={onAdd} onViewDetail={onViewDetail} />
        </div>
      </div>}
  </section>;
}
