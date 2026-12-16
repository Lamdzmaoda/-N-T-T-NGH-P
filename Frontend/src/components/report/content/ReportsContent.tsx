import { useCallback, useEffect, useMemo, useState } from "react";
import { ArrowDownLeft, ArrowUpRight, CalendarDays, ChevronDown, Download, Scale, Search } from "lucide-react";
import { toast } from "sonner";
import { CountingNumber } from "@animate-ui/react/primitives/texts/counting-number";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { analyticsService } from "@/services/analyticsService";
import { transactionService } from "@/services/transactionService";
import { useAuthStore } from "@/stores/useAuthStore";
import { getErrorMessage } from "@/lib/errorHandler";
import { cn } from "@/lib/utils";
import type { CategoryExpenseResponse, DashboardSummaryResponse } from "@/types/analytics";
import { ReportCategoryChart, ReportTotalsChart } from "./ReportComparisonCharts";
import { ReportInsightsPanel } from "./ReportInsightsPanel";

type Result<T> = { data?: T; error?: string; loading: boolean };
const money = (value: number) => `${new Intl.NumberFormat("vi-VN").format(value)} ₫`;
const signedMoney = (value: number) => value > 0 ? `+${money(value)}` : value < 0 ? `−${money(Math.abs(value))}` : money(0);

function useReportData<T>(load: () => Promise<T>): Result<T> {
  const [result, setResult] = useState<{ request: () => Promise<T>; result: Result<T> }>();
  useEffect(() => {
    let current = true;
    load().then((data) => { if (current) setResult({ request: load, result: { data, loading: false } }); })
      .catch((error: unknown) => { if (current) setResult({ request: load, result: { error: getErrorMessage(error, "Không thể tải dữ liệu."), loading: false } }); });
    return () => { current = false; };
  }, [load]);
  return result?.request === load ? result.result : { loading: true };
}

function PeriodSelect({ label, month, year, years, onMonth, onYear }: {
  label: string; month: number; year: number; years: number[]; onMonth: (value: number) => void; onYear: (value: number) => void;
}) {
  return <div className="flex flex-wrap items-center gap-2">
    <span className="text-sm text-muted-foreground">{label}</span>
    <NativeSelect className="*:data-[slot=native-select]:h-11 sm:*:data-[slot=native-select]:h-8" aria-label={`Tháng ${label.toLowerCase()}`} value={month} onChange={(event) => onMonth(Number(event.target.value))}>
      {Array.from({ length: 12 }, (_, index) => <NativeSelectOption key={index + 1} value={index + 1}>Tháng {index + 1}</NativeSelectOption>)}
    </NativeSelect>
    <NativeSelect className="*:data-[slot=native-select]:h-11 sm:*:data-[slot=native-select]:h-8" aria-label={`Năm ${label.toLowerCase()}`} value={year} onChange={(event) => onYear(Number(event.target.value))}>
      {years.map((value) => <NativeSelectOption key={value} value={value}>{value}</NativeSelectOption>)}
    </NativeSelect>
  </div>;
}

export default function ReportsContent() {
  const [now] = useState(() => new Date());
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());
  const [comparison, setComparison] = useState(() => ({ month: now.getMonth() === 0 ? 12 : now.getMonth(), year: now.getMonth() === 0 ? now.getFullYear() - 1 : now.getFullYear() }));
  const [query, setQuery] = useState("");
  const [exporting, setExporting] = useState(false);
  const [periodOpen, setPeriodOpen] = useState(false);
  const ownerId = useAuthStore((state) => state.user?.id);
  const years = Array.from({ length: 12 }, (_, index) => now.getFullYear() - index);
  const loadCurrent = useCallback(() => ownerId ? analyticsService.getDashboardSummary(month, year) : Promise.reject(new Error("Chưa đăng nhập.")), [ownerId, month, year]);
  const loadPrevious = useCallback(() => ownerId ? analyticsService.getDashboardSummary(comparison.month, comparison.year) : Promise.reject(new Error("Chưa đăng nhập.")), [ownerId, comparison.month, comparison.year]);
  const loadCategories = useCallback(() => ownerId ? analyticsService.getCategoryExpenses(undefined, month, year) : Promise.reject(new Error("Chưa đăng nhập.")), [ownerId, month, year]);
  const loadPreviousCategories = useCallback(() => ownerId ? analyticsService.getCategoryExpenses(undefined, comparison.month, comparison.year) : Promise.reject(new Error("Chưa đăng nhập.")), [ownerId, comparison.month, comparison.year]);
  const current = useReportData<DashboardSummaryResponse>(loadCurrent);
  const previous = useReportData<DashboardSummaryResponse>(loadPrevious);
  const categories = useReportData<CategoryExpenseResponse[]>(loadCategories);
  const previousCategories = useReportData<CategoryExpenseResponse[]>(loadPreviousCategories);
  const rows = useMemo(() => {
    if (!categories.data || !previousCategories.data) return [];
    const entries = new Map<string, { id: string; name: string; current: number; previous: number }>();
    categories.data.forEach((item) => entries.set(item.categoryId, { id: item.categoryId, name: item.categoryName, current: item.amount, previous: 0 }));
    previousCategories.data.forEach((item) => {
      const existing = entries.get(item.categoryId);
      if (existing) existing.previous = item.amount;
      else entries.set(item.categoryId, { id: item.categoryId, name: item.categoryName, current: 0, previous: item.amount });
    });
    return [...entries.values()].sort((a, b) => b.current - a.current || b.previous - a.previous);
  }, [categories.data, previousCategories.data]);
  const total = categories.data?.reduce((sum, item) => sum + item.amount, 0) ?? 0;
  const visibleRows = rows.filter((row) => row.name.toLocaleLowerCase("vi").includes(query.trim().toLocaleLowerCase("vi")));
  const topCategory = categories.data?.filter((item) => item.amount > 0).sort((a, b) => b.amount - a.amount)[0];
  const loading = current.loading || previous.loading;
  const comparisonError = current.error || previous.error;
  const categoryError = categories.error || previousCategories.error;
  const currentPeriod = `${year}-${String(month).padStart(2, "0")}`;
  const comparisonPeriod = `${comparison.year}-${String(comparison.month).padStart(2, "0")}`;
  const periods = {
    current: `Kỳ báo cáo ${month}/${year}`,
    previous: `Kỳ đối chiếu ${comparison.month}/${comparison.year}`,
  };

  async function exportExcel() {
    setExporting(true);
    const prefix = `${year}-${String(month).padStart(2, "0")}`;
    try {
      await transactionService.exportToExcel({ startDate: `${prefix}-01`, endDate: `${prefix}-${new Date(year, month, 0).getDate()}` });
      toast.success("Đã xuất sao kê giao dịch.");
    } catch (error) { toast.error(getErrorMessage(error, "Không thể xuất sao kê giao dịch.")); }
    finally { setExporting(false); }
  }

  const metrics = [
    { label: "Thu nhập", current: current.data?.totalIncome, previous: previous.data?.totalIncome, icon: ArrowDownLeft, tone: "text-success bg-success/10" },
    { label: "Chi tiêu", current: current.data?.totalExpense, previous: previous.data?.totalExpense, icon: ArrowUpRight, tone: "text-destructive bg-destructive/10" },
    { label: "Thu − chi", current: current.data?.totalSavings, previous: previous.data?.totalSavings, icon: Scale, tone: "text-primary bg-primary/10" },
  ];
  return <div className="mx-auto flex min-w-0 max-w-7xl flex-col gap-3 pb-6 sm:gap-5">
    <header className="flex min-w-0 items-start justify-between gap-2">
      <div className="min-w-0"><h1 className="text-xl font-bold tracking-tight sm:text-2xl">Báo cáo & Phân tích</h1><p className="mt-1 hidden text-sm text-muted-foreground sm:block">So sánh thu chi giữa hai kỳ.</p></div>
      <Button variant="outline" aria-label="Xuất Excel kỳ báo cáo" className="size-11 shrink-0 sm:h-9 sm:w-auto" onClick={exportExcel} disabled={exporting}><Download aria-hidden="true" /><span className="hidden sm:inline">{exporting ? "Đang xuất…" : "Xuất Excel"}</span></Button>
    </header>
    <section aria-label="Chọn kỳ báo cáo" className="min-w-0 rounded-xl border border-border bg-card">
      <button type="button" aria-expanded={periodOpen} aria-controls="report-period-fields" onClick={() => setPeriodOpen(open => !open)}
        className="flex min-h-11 w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sm sm:hidden">
        <CalendarDays className="size-4 shrink-0 text-primary" aria-hidden="true" />
        <span className="min-w-0 flex-1">Tháng {month}/{year} <span className="text-muted-foreground">so với {comparison.month}/{comparison.year}</span></span>
        <ChevronDown className={cn("size-4 shrink-0", periodOpen && "rotate-180")} aria-hidden="true" />
      </button>
      <div id="report-period-fields" className={cn("flex-wrap items-center gap-x-6 gap-y-3 p-3 sm:flex sm:p-4", periodOpen ? "flex border-t border-border sm:border-t-0" : "hidden")}>
        <PeriodSelect label="Kỳ báo cáo" month={month} year={year} years={years} onMonth={setMonth} onYear={setYear} />
        <PeriodSelect label="So sánh với" month={comparison.month} year={comparison.year} years={years} onMonth={(value) => setComparison((old) => ({ ...old, month: value }))} onYear={(value) => setComparison((old) => ({ ...old, year: value }))} />
      </div>
    </section>
    <section className="min-w-0 rounded-xl border border-border bg-card p-3 shadow-xs sm:p-5">
      <h2 className="font-semibold">So sánh thu chi</h2>
      {loading ? <p role="status" className="py-8 text-center text-sm text-muted-foreground">Đang tải số liệu…</p> : comparisonError ? <p role="alert" className="py-8 text-center text-sm text-destructive">Không thể tải dữ liệu so sánh: {comparisonError}</p> : <>
        <ReportTotalsChart periods={periods} values={metrics.map(({ label, current, previous }) => ({
          label, current: current ?? 0, previous: previous ?? 0,
        }))} />
        <div className="mt-3 grid divide-y divide-border md:mt-4 md:grid-cols-3 md:gap-3 md:divide-none">
        {metrics.map(({ label, current: value, previous: old, icon: Icon, tone }) => <div key={label} className="grid min-w-0 grid-cols-2 items-start gap-x-2 gap-y-1 py-2.5 md:block md:rounded-xl md:border md:border-border md:p-4">
          <div className="flex min-w-0 items-center gap-2 text-sm text-muted-foreground"><span className={cn("flex size-7 shrink-0 items-center justify-center rounded-md md:size-10", tone)}><Icon className="size-4 md:size-5" aria-hidden="true" /></span>{label}</div>
          <p className="min-w-0 break-words text-right font-semibold tabular-nums md:mt-3 md:text-left md:text-xl" aria-label={money(value ?? 0)}><span aria-hidden="true"><CountingNumber number={value ?? 0} thousandSeparator="." /> ₫</span></p>
          <p className="text-xs text-muted-foreground md:mt-2">Kỳ đối chiếu: {money(old ?? 0)}</p>
          <p className="min-w-0 break-words text-right text-xs font-medium text-primary md:mt-1 md:text-left md:text-sm">{signedMoney((value ?? 0) - (old ?? 0))}</p>
        </div>)}
        </div>
      </>}
    </section>
    <div className="grid min-w-0 grid-cols-1 gap-3 sm:gap-5 lg:grid-cols-3">
      <section className="min-w-0 rounded-xl border border-border bg-card p-3 shadow-xs sm:p-5 lg:col-span-2">
        <div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="font-semibold">Chi tiêu theo danh mục</h2><p className="mt-1 text-sm text-muted-foreground">Đối chiếu số tiền và mức thay đổi giữa hai kỳ.</p></div><div className="relative w-full sm:w-56"><Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" /><Input aria-label="Tìm danh mục báo cáo" placeholder="Tìm danh mục…" className="pl-9" value={query} onChange={(event) => setQuery(event.target.value)} /></div></div>
        {categories.loading || previousCategories.loading ? <p role="status" className="py-10 text-center text-sm text-muted-foreground">Đang tải danh mục…</p> : categoryError ? <p role="alert" className="py-10 text-center text-sm text-destructive">Không thể tải danh mục: {categoryError}</p> : visibleRows.length === 0 ? <p className="py-10 text-center text-sm text-muted-foreground">{query ? "Không tìm thấy danh mục phù hợp." : "Chưa có chi tiêu theo danh mục trong hai kỳ."}</p> : <>
          <ReportCategoryChart periods={periods} values={visibleRows.map(({ id, name, current, previous }) => ({
            id, label: name, current, previous,
          }))} />
          <ul className="mt-2 divide-y divide-border sm:hidden" aria-label="Chi tiêu từng danh mục">
            {visibleRows.map(row => <li key={row.id} className="space-y-1 py-2.5 text-sm">
              <div className="flex flex-wrap justify-between gap-x-2"><strong className="min-w-0 break-words">{row.name}</strong><span className="tabular-nums">{money(row.current)}</span></div>
              <div className="flex flex-wrap justify-between gap-x-2 text-xs text-muted-foreground">
                <span>Kỳ đối chiếu: {money(row.previous)}</span><span className="tabular-nums">{signedMoney(row.current - row.previous)}</span>
              </div>
              <p className="text-xs text-muted-foreground">Tỷ trọng kỳ này: {total ? (row.current / total * 100).toLocaleString("vi-VN", { maximumFractionDigits: 1 }) : "0"}%</p>
            </li>)}
          </ul>
          <div className="mt-4 hidden overflow-x-auto sm:block"><table className="w-full text-left text-sm"><thead className="border-b border-border text-xs text-muted-foreground"><tr><th className="py-3 pr-4 font-medium">Danh mục</th><th className="px-3 py-3 text-right font-medium">Kỳ báo cáo</th><th className="px-3 py-3 text-right font-medium">Tỷ trọng</th><th className="px-3 py-3 text-right font-medium">Kỳ so sánh</th><th className="py-3 pl-3 text-right font-medium">Chênh lệch</th></tr></thead><tbody className="divide-y divide-border">{visibleRows.map((row) => <tr key={row.id}><th scope="row" className="py-3 pr-4 font-medium">{row.name}</th><td className="px-3 py-3 text-right tabular-nums">{money(row.current)}</td><td className="px-3 py-3 text-right tabular-nums text-muted-foreground">{total ? (row.current / total * 100).toLocaleString("vi-VN", { maximumFractionDigits: 1 }) : "0"}%</td><td className="px-3 py-3 text-right tabular-nums">{money(row.previous)}</td><td className="py-3 pl-3 text-right tabular-nums">{signedMoney(row.current - row.previous)}</td></tr>)}</tbody></table></div></>}
      </section>
      <ReportInsightsPanel
        key={`${ownerId}/${currentPeriod}/${comparisonPeriod}`}
        current={currentPeriod}
        previous={comparisonPeriod}
        ready={Boolean(current.data && previous.data && categories.data && previousCategories.data)}
      >
        <div className="grid gap-2">
          <div className="rounded-lg border border-primary/10 bg-primary/5 p-4"><p className="text-sm font-medium text-primary">Cân đối thu chi</p><p className="mt-2 text-sm text-muted-foreground">{current.loading ? "Đang tải…" : current.error || !current.data ? "Chưa thể tải dữ liệu." : current.data.totalIncome === 0 && current.data.totalExpense === 0 ? "Chưa có thu nhập hoặc chi tiêu trong kỳ này." : current.data.totalIncome > current.data.totalExpense ? `Thu nhập lớn hơn chi tiêu ${money(current.data.totalIncome - current.data.totalExpense)} trong kỳ này.` : current.data.totalExpense > current.data.totalIncome ? `Chi tiêu vượt thu nhập ${money(current.data.totalExpense - current.data.totalIncome)} trong kỳ này.` : "Thu nhập và chi tiêu bằng nhau trong kỳ này."}</p></div>
          <div className="rounded-lg border border-success/10 bg-success/5 p-4"><p className="text-sm font-medium text-success">Khoản chi lớn nhất</p><p className="mt-2 text-sm text-muted-foreground">{categories.loading ? "Đang tải…" : categories.error ? "Chưa thể tải dữ liệu danh mục." : topCategory && total > 0 ? `${topCategory.categoryName} chiếm ${(topCategory.amount / total * 100).toLocaleString("vi-VN", { maximumFractionDigits: 1 })}% chi tiêu có danh mục (${money(topCategory.amount)}).` : "Chưa có chi tiêu theo danh mục trong kỳ này."}</p></div>
          <div className="rounded-lg border border-border bg-muted/30 p-4"><p className="text-sm font-medium">So với kỳ đối chiếu</p><p className="mt-2 text-sm text-muted-foreground">{loading ? "Đang tải…" : comparisonError || !current.data || !previous.data ? "Chưa thể tải dữ liệu so sánh." : previous.data.totalExpense === 0 ? "Kỳ đối chiếu có tổng chi bằng 0 ₫, chưa thể tính tỷ lệ thay đổi." : current.data.totalExpense === previous.data.totalExpense ? "Chi tiêu không đổi so với kỳ đối chiếu." : `Chi tiêu ${current.data.totalExpense > previous.data.totalExpense ? "tăng" : "giảm"} ${(Math.abs(current.data.totalExpense - previous.data.totalExpense) / previous.data.totalExpense * 100).toLocaleString("vi-VN", { maximumFractionDigits: 1 })}% (${money(Math.abs(current.data.totalExpense - previous.data.totalExpense))}) so với kỳ đối chiếu.`}</p></div>
        </div>
      </ReportInsightsPanel>
    </div>
  </div>;
}
