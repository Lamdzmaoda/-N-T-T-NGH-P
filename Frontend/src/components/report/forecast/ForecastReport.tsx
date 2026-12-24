import { useEffect, useState } from "react";
import { AlertTriangle, Calculator, RefreshCw, SlidersHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import { analyticsService } from "@/services/analyticsService";
import { getErrorMessage } from "@/lib/errorHandler";
import { cn } from "@/lib/utils";
import type { Forecast, ForecastOptions } from "@/types/forecast";
import { ForecastCalendar } from "./ForecastCalendar";
import { ForecastDialog } from "./ForecastDialog";
import { ForecastDayChart } from "./ForecastDayChart";
import { ForecastPayments } from "./ForecastPayments";
import { AllowanceExplanation, ForecastExplanation } from "./ForecastExplanation";
import { dateLabel, money } from "./format";

export default function ForecastReport() {
  const [days, setDays] = useState(30);
  const [dialog, setDialog] = useState<"settings" | "simulate" | null>(null);
  const [options, setOptions] = useState<ForecastOptions | null>(null);
  const [refresh, setRefresh] = useState(0);
  const [result, setResult] = useState<{
    days: number; options: ForecastOptions | null; refresh: number; data?: Forecast; error?: string;
  }>();
  const loading = !result || result.days !== days || result.options !== options || result.refresh !== refresh;
  const error = loading ? undefined : result.error;
  const data = loading ? undefined : result.data;

  useEffect(() => {
    const controller = new AbortController();
    analyticsService.forecast(days, options, controller.signal)
      .then(data => { if (!controller.signal.aborted) setResult({ days, options, refresh, data }); })
      .catch(err => {
        if (!controller.signal.aborted) setResult({
          days, options, refresh, error: getErrorMessage(err, "Không thể tính dự báo."),
        });
      });
    return () => controller.abort();
  }, [days, options, refresh]);

  const expense = options?.expense;
  const totals = data?.projected;
  const active = data && totals && !loading && !error;
  return <div className="mx-auto grid max-w-7xl gap-5">
    <header>
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Dự báo dòng tiền</h1>
        <p className="mt-1 text-sm text-muted-foreground">Ước tính số dư cuối mỗi ngày từ các ví khả dụng.</p>
      </div>
    </header>
    {active && <section data-tour="forecast-summary" className="min-w-0 space-y-3 rounded-xl border border-border bg-card p-4 sm:p-5" aria-label="Tổng quan dự báo">
      <p className="text-sm text-muted-foreground">Số dư dự kiến cuối ngày {dateLabel(data.end)}</p>
      <p className={cn("break-words text-3xl font-bold tabular-nums", totals.closing < 0 && "text-destructive")}>{money(totals.closing)}</p>
      {expense && <p className="text-sm text-muted-foreground">Trước mô phỏng · {money(data.baseline.closing)}</p>}
      {totals.firstShortfall && <div role="alert" className="flex items-start gap-3 rounded-lg bg-destructive/10 p-3 text-sm text-destructive">
        <AlertTriangle className="size-5 shrink-0" aria-hidden="true" />
        <div><strong>Số dư có thể âm từ {dateLabel(totals.firstShortfall)}</strong>
          <p>Mức thiếu lớn nhất trong kỳ là {money(totals.maxShortfall)}.</p></div>
      </div>}
      {!totals.firstShortfall && options && options.reserve > 0 && data.days.some(day => day.balance < options.reserve) &&
        <p className="text-sm text-destructive">Số dư dự kiến có thể xuống dưới mức dự phòng {money(options.reserve)}.</p>}
    </section>}
    <div data-tour="forecast-actions" className="flex flex-wrap gap-2">
      <Button className="h-11 sm:h-9" disabled={!active} onClick={() => setDialog("simulate")}><Calculator />{expense ? "Sửa mô phỏng" : "Mô phỏng khoản chi"}</Button>
      <Button className="h-11 sm:h-9" variant="outline" disabled={!active} onClick={() => setDialog("settings")}><SlidersHorizontal />Tùy chỉnh</Button>
      <Button className="size-11 sm:size-9" variant="outline" size="icon" aria-label="Tải lại dự báo" disabled={loading} onClick={() => setRefresh(n => n + 1)}><RefreshCw /></Button>
    </div>
    <div className="flex flex-wrap items-center justify-between gap-2">
      <div data-tour="forecast-days" className="flex gap-1 rounded-lg bg-muted p-1" role="group" aria-label="Kỳ dự báo">
        {[7,30,90].map(n => <Button key={n} size="sm" className="h-11 sm:h-8" variant={days === n ? "default" : "ghost"} aria-pressed={days === n}
          onClick={() => {
            if (days === n) return;
            setDays(n);
            if (options) {
              const last = result?.data?.days[n - 1]?.date;
              setOptions({ ...options, expense: last && expense && expense.date > last ? undefined : expense });
            }
          }}>{n} ngày</Button>)}
      </div>
      {options && <Button variant="link" size="sm" onClick={() => setOptions(null)}>Đặt lại dự báo</Button>}
      {active && <span className="text-sm text-muted-foreground">{dateLabel(data.start)} – {dateLabel(data.end)}</span>}
    </div>
    {loading && <p role="status" className="py-10 text-center text-muted-foreground">Đang tính dòng tiền…</p>}
    {error && <p role="alert" className="text-destructive">{error}</p>}
    {active && <>
      {expense && <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-muted p-3 text-sm">
        <div><strong>{expense.name}</strong> · −{money(expense.amount)} ngày {dateLabel(expense.date)}
          <p className="text-xs text-muted-foreground">Trước mô phỏng, hạn mức chi tối đa là {money(data.baseline.dailyAllowance)}/ngày.
            {data.baseline.firstShortfall ? " Có thể thiếu tiền từ " + dateLabel(data.baseline.firstShortfall) + "." : " Không có ngày âm số dư."}</p>
        </div>
        <Button size="sm" variant="outline" onClick={() => setOptions({ ...options!, expense: undefined })}>Bỏ mô phỏng</Button>
      </div>}
      <div className="grid min-w-0 gap-4 lg:grid-cols-2">
        <ForecastDayChart key={data.start + data.end + (expense?.date ?? "")} data={data} simulated={Boolean(expense)} />
        <ForecastPayments key={data.start + data.end} days={data.days} />
      </div>
      <section className="min-w-0 space-y-5 rounded-xl border border-border bg-card p-4 shadow-xs md:p-6">
        <AllowanceExplanation data={data} options={options} />
        <dl className="grid gap-3 border-y border-border py-4 sm:grid-cols-3">
          {([["Khả dụng ban đầu", data.opening], ["Dòng tiền vào", totals.income], ["Dòng tiền ra", totals.expense]] as const).map(([name,value]) =>
            <div key={name}><dt className="text-xs text-muted-foreground">{name}</dt>
              <dd className="mt-1 font-semibold tabular-nums">{money(value)}</dd></div>)}
        </dl>
        <ForecastExplanation data={data} options={options} />
        <div className="space-y-2 text-sm text-muted-foreground">
          {options?.receivables && <p>Dòng tiền vào bao gồm các khoản cho vay dự kiến thu đúng hạn.</p>}
          {data.loans.length > 0 && <button type="button" className="text-left font-medium text-primary underline underline-offset-4" onClick={() => setDialog("settings")}>
            Xem {data.loans.length} khoản vay · Đã tính {data.days.flatMap(d => d.entries).filter(e => e.kind === "LOAN").length} lần trả nợ
          </button>}
          {data.notices.map((note, i) => <p key={i}>{note}</p>)}
          <details>
            <summary className="cursor-pointer font-medium text-foreground">Cách tính và giả định</summary>
            <div className="mt-2 space-y-1">
              <p>Chỉ tính tiền mặt, ngân hàng và ví điện tử đang hoạt động, có tính vào tổng số dư. Chuyển giữa các ví này không làm đổi số dư chung.</p>
              <p>Giả định các lịch định kỳ và kỳ trả nợ được thực hiện đúng hạn. Tất toán toàn bộ chỉ được tính khi bạn chọn. Khoản phải thu được tính khi bật tùy chọn.</p>
              <p>Để tính hạn mức, MoniQ kiểm tra từng ngày, lấy tiền khả dụng sau các khoản đã lên kế hoạch và dự phòng chia cho số ngày đã qua kể từ đầu kỳ. Mức thấp nhất, làm tròn xuống, là trần chi sinh hoạt mỗi ngày. Chi sinh hoạt ước tính không bị trừ thêm khi tính trần này.</p>
              <p>Dự báo tính số dư cuối ngày, chưa xét thứ tự thu và chi trong ngày hoặc số dư từng ví.</p>
            </div>
          </details>
        </div>
      </section>
      <ForecastCalendar days={data.days} />
      {dialog && <ForecastDialog data={data} options={options} simulate={dialog === "simulate"}
        close={() => setDialog(null)} apply={next => { setOptions(next); setDialog(null); }} />}
    </>}
  </div>;
}
