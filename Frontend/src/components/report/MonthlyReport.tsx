import { useEffect, useState } from "react";
import { useSearchParams } from "react-router";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Button } from "@/components/ui/button";
import { analyticsService, type MonthlyReportResponse } from "@/services/analyticsService";

const currency = new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" });
const number = new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 1 });
const displayDate = (value: string) => value.split("-").reverse().join("/");

export default function MonthlyReport() {
  const [params, setParams] = useSearchParams();
  const month = params.get("month") ?? undefined;

  return <MonthlyReportPeriod key={month ?? "latest"} month={month} selectMonth={value => {
    setParams(previous => {
      const next = new URLSearchParams(previous);
      next.set("month", value);
      return next;
    });
  }} />;
}

function MonthlyReportPeriod({ month, selectMonth }: { month?: string; selectMonth: (value: string) => void }) {
  const [data, setData] = useState<MonthlyReportResponse>();
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    analyticsService.monthlyReport(month, controller.signal)
      .then(result => { if (!controller.signal.aborted) setData(result); })
      .catch(() => { if (!controller.signal.aborted) setError(true); });
    return () => controller.abort();
  }, [month, attempt]);

  const report = data?.report;
  return (
    <section className="mx-auto max-w-5xl space-y-5">
      <header data-tour="monthly-header" className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Tổng kết tháng</h1>
          <p className="text-sm text-muted-foreground">Số liệu được lưu khi MoniQ chốt kỳ báo cáo.</p>
        </div>
        {!!data?.months.length && (
          <label className="space-y-1 text-sm">
            <span className="block font-medium">Kỳ báo cáo</span>
            <NativeSelect value={report?.month ?? ""} onChange={event => selectMonth(event.target.value)}>
              {!report && <NativeSelectOption value="" disabled>Chọn tháng</NativeSelectOption>}
              {data.months.map(period => <NativeSelectOption key={period} value={period}>{displayDate(period)}</NativeSelectOption>)}
            </NativeSelect>
          </label>
        )}
      </header>
      {error ? (
        <div role="alert" className="space-y-2">
          <p className="text-sm text-destructive">Không tải được tổng kết tháng.</p>
          <Button size="sm" variant="outline" onClick={() => { setError(false); setAttempt(value => value + 1); }}>Thử lại</Button>
        </div>
      ) : !data ? <p role="status" className="text-sm text-muted-foreground">Đang tải báo cáo…</p>
        : !report ? <p className="rounded-xl border border-border bg-card p-5 text-sm text-muted-foreground">
          {month ? "Chưa có bản tổng kết đã lưu cho tháng này." : "Chưa có bản tổng kết đã lưu. MoniQ tự tổng kết sau khi tháng kết thúc."}
        </p> : (
        <>
          <div data-tour="monthly-kpi" className="grid gap-3 sm:grid-cols-3">
            {[
              { label: "Tổng thu", amount: report.income, previous: report.previousIncome },
              { label: "Tổng chi", amount: report.expense, previous: report.previousExpense },
              { label: "Chênh lệch thu–chi", amount: report.net, previous: report.previousNet },
            ].map(item => (
              <div key={item.label} className="rounded-xl border border-border bg-card p-4">
                <p className="text-sm text-muted-foreground">{item.label}</p>
                <p className="mt-1 text-xl font-semibold tabular-nums">{currency.format(item.amount)}</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  {item.previous == null ? "Chưa có số liệu tháng trước" : `Tháng trước ${currency.format(item.previous)}`}
                </p>
              </div>
            ))}
          </div>
          <section className="space-y-3 rounded-xl border border-border bg-card p-5">
            <h2 className="font-semibold">Biến động chi tiêu</h2>
            {report.largestIncrease && <p className="text-sm">
              <strong>{report.largestIncrease.name}</strong> tăng nhiều nhất so với tháng trước,
              từ {currency.format(report.largestIncrease.previous)} lên {currency.format(report.largestIncrease.current)}
              {" "}(+{currency.format(report.largestIncrease.increase)}).
            </p>}
            {report.anomalies.length ? (
              <ul className="divide-y divide-border">
                {report.anomalies.map((item, index) => (
                  <li key={`${item.name}-${index}`} className="py-2 text-sm">
                    <strong>{item.name}</strong> tăng {number.format(item.growthPercent)}% so với trung bình {item.comparisonMonths} tháng đối chiếu.
                    <p className="text-muted-foreground">{currency.format(item.current)} trong kỳ · Trung bình {currency.format(item.average)}</p>
                  </li>
                ))}
              </ul>
            ) : <p className="text-sm text-muted-foreground">Bản tổng kết không ghi nhận danh mục tăng bất thường.</p>}
          </section>
          {report.largestExpenses.length > 0 && (
            <section className="space-y-2 rounded-xl border border-border bg-card p-5">
              <h2 className="font-semibold">Các khoản chi lớn nhất</h2>
              <ul className="divide-y divide-border">
                {report.largestExpenses.map((item, index) => (
                  <li key={`${item.date}-${index}`} className="flex flex-wrap justify-between gap-x-4 gap-y-1 py-2 text-sm">
                    <span className="min-w-0 break-words">{item.description} <span className="text-muted-foreground">· {displayDate(item.date)}</span></span>
                    <strong className="tabular-nums">{currency.format(item.amount)}</strong>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </>
      )}
    </section>
  );
}
