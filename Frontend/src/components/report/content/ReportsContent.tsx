import { useCallback, useEffect, useMemo, useState } from "react";
import { ArrowDownLeft, ArrowUpRight, CalendarDays, Download, Scale, Search } from "lucide-react";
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
import "../report.css";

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
    <NativeSelect aria-label={`Tháng ${label.toLowerCase()}`} value={month} onChange={(event) => onMonth(Number(event.target.value))}>
      {Array.from({ length: 12 }, (_, index) => <NativeSelectOption key={index + 1} value={index + 1}>Tháng {index + 1}</NativeSelectOption>)}
    </NativeSelect>
    <NativeSelect aria-label={`Năm ${label.toLowerCase()}`} value={year} onChange={(event) => onYear(Number(event.target.value))}>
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
  return <div className="report-page mx-auto grid max-w-7xl gap-5">
    <header className="flex flex-wrap items-center justify-between gap-4">
      <div><h1 className="text-2xl font-bold tracking-tight">Báo cáo & Phân tích</h1><p className="mt-1 text-sm text-muted-foreground">So sánh các kỳ để hiểu rõ tiền của bạn thay đổi thế nào.</p></div>
      <Button variant="outline" onClick={exportExcel} disabled={exporting}><Download data-icon="inline-start" />{exporting ? "Đang xuất…" : "Xuất Excel"}</Button>
    </header>
    <section aria-label="Chọn kỳ báo cáo" className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-primary/10 bg-primary/5 p-4 shadow-xs">
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
        <PeriodSelect label="Kỳ báo cáo" month={month} year={year} years={years} onMonth={setMonth} onYear={setYear} />
        <PeriodSelect label="So sánh với" month={comparison.month} year={comparison.year} years={years} onMonth={(value) => setComparison((old) => ({ ...old, month: value }))} onYear={(value) => setComparison((old) => ({ ...old, year: value }))} />
      </div>
      <span className="flex items-center gap-2 text-xs text-muted-foreground"><CalendarDays className="size-4" />Excel xuất kỳ báo cáo</span>
    </section>
    <section className="rounded-xl border border-border bg-card p-5 shadow-xs">
      <div><h2 className="font-semibold">So sánh thu chi</h2><p className="mt-1 text-sm text-muted-foreground">Tháng {month}/{year} so với tháng {comparison.month}/{comparison.year}</p></div>
      {loading ? <p role="status" className="py-8 text-center text-sm text-muted-foreground">Đang tải số liệu…</p> : comparisonError ? <p role="alert" className="py-8 text-center text-sm text-destructive">Không thể tải dữ liệu so sánh: {comparisonError}</p> : <div className="mt-5 grid gap-3 md:grid-cols-3">
        {metrics.map(({ label, current: value, previous: old, icon: Icon, tone }) => <div key={label} className="rounded-xl border border-border bg-card p-4 shadow-xs transition-colors hover:bg-muted/30 motion-reduce:transition-none">
          <div className="flex items-center gap-3 text-sm text-muted-foreground"><span className={cn("flex size-10 items-center justify-center rounded-lg", tone)}><Icon className="size-5" aria-hidden="true" /></span>{label}</div>
          <p className="mt-3 break-words text-xl font-semibold tabular-nums" aria-label={money(value ?? 0)}><span aria-hidden="true"><CountingNumber number={value ?? 0} thousandSeparator="." /> ₫</span></p>
          <p className="mt-2 text-xs text-muted-foreground">Kỳ so sánh: {money(old ?? 0)}</p>
          <p className="mt-1 text-sm font-medium text-primary">{signedMoney((value ?? 0) - (old ?? 0))}</p>
        </div>)}
      </div>}
    </section>
    <div className="grid gap-5 lg:grid-cols-3">
      <section className="rounded-xl border border-border bg-card p-5 shadow-xs lg:col-span-2">
        <div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="font-semibold">Chi tiêu theo danh mục</h2><p className="mt-1 text-sm text-muted-foreground">Đối chiếu số tiền và mức thay đổi giữa hai kỳ.</p></div><div className="relative w-full sm:w-56"><Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" /><Input aria-label="Tìm danh mục báo cáo" placeholder="Tìm danh mục…" className="pl-9" value={query} onChange={(event) => setQuery(event.target.value)} /></div></div>
        {categories.loading || previousCategories.loading ? <p role="status" className="py-10 text-center text-sm text-muted-foreground">Đang tải danh mục…</p> : categoryError ? <p role="alert" className="py-10 text-center text-sm text-destructive">Không thể tải danh mục: {categoryError}</p> : visibleRows.length === 0 ? <p className="py-10 text-center text-sm text-muted-foreground">{query ? "Không tìm thấy danh mục phù hợp." : "Chưa có chi tiêu theo danh mục trong hai kỳ."}</p> : <div className="mt-4 overflow-x-auto"><table className="w-full text-left text-sm"><thead className="border-b border-border text-xs text-muted-foreground"><tr><th className="py-3 pr-4 font-medium">Danh mục</th><th className="px-3 py-3 text-right font-medium">Kỳ báo cáo</th><th className="px-3 py-3 text-right font-medium">Tỷ trọng</th><th className="px-3 py-3 text-right font-medium">Kỳ so sánh</th><th className="py-3 pl-3 text-right font-medium">Chênh lệch</th></tr></thead><tbody className="divide-y divide-border">{visibleRows.map((row) => <tr key={row.id}><th scope="row" className="py-3 pr-4 font-medium">{row.name}</th><td className="px-3 py-3 text-right tabular-nums">{money(row.current)}</td><td className="px-3 py-3 text-right tabular-nums text-muted-foreground">{total ? (row.current / total * 100).toLocaleString("vi-VN", { maximumFractionDigits: 1 }) : "0"}%</td><td className="px-3 py-3 text-right tabular-nums">{money(row.previous)}</td><td className="py-3 pl-3 text-right tabular-nums">{signedMoney(row.current - row.previous)}</td></tr>)}</tbody></table></div>}
      </section>
      <section className="rounded-xl border border-border bg-card p-5 shadow-xs">
        <h2 className="font-semibold">Nhận định kỳ báo cáo</h2><p className="mt-1 text-sm text-muted-foreground">Tự động tổng hợp từ số liệu đã chọn.</p>
        <div className="mt-5 grid gap-3">
          <div className="rounded-lg border border-primary/10 bg-primary/5 p-4"><p className="text-sm font-medium text-primary">Cân đối thu chi</p><p className="mt-2 text-sm text-muted-foreground">{current.loading ? "Đang tải…" : current.error || !current.data ? "Chưa thể tải dữ liệu." : current.data.totalIncome === 0 && current.data.totalExpense === 0 ? "Chưa có thu nhập hoặc chi tiêu trong kỳ này." : current.data.totalIncome > current.data.totalExpense ? `Thu nhập lớn hơn chi tiêu ${money(current.data.totalIncome - current.data.totalExpense)} trong kỳ này.` : current.data.totalExpense > current.data.totalIncome ? `Chi tiêu vượt thu nhập ${money(current.data.totalExpense - current.data.totalIncome)} trong kỳ này.` : "Thu nhập và chi tiêu bằng nhau trong kỳ này."}</p></div>
          <div className="rounded-lg border border-success/10 bg-success/5 p-4"><p className="text-sm font-medium text-success">Khoản chi lớn nhất</p><p className="mt-2 text-sm text-muted-foreground">{categories.loading ? "Đang tải…" : categories.error ? "Chưa thể tải dữ liệu danh mục." : topCategory && total > 0 ? `${topCategory.categoryName} chiếm ${(topCategory.amount / total * 100).toLocaleString("vi-VN", { maximumFractionDigits: 1 })}% chi tiêu có danh mục (${money(topCategory.amount)}).` : "Chưa có chi tiêu theo danh mục trong kỳ này."}</p></div>
          <div className="rounded-lg border border-border bg-muted/30 p-4"><p className="text-sm font-medium">So với kỳ đối chiếu</p><p className="mt-2 text-sm text-muted-foreground">{loading ? "Đang tải…" : comparisonError || !current.data || !previous.data ? "Chưa thể tải dữ liệu so sánh." : previous.data.totalExpense === 0 ? "Kỳ đối chiếu có tổng chi bằng 0 ₫, chưa thể tính tỷ lệ thay đổi." : current.data.totalExpense === previous.data.totalExpense ? "Chi tiêu không đổi so với kỳ đối chiếu." : `Chi tiêu ${current.data.totalExpense > previous.data.totalExpense ? "tăng" : "giảm"} ${(Math.abs(current.data.totalExpense - previous.data.totalExpense) / previous.data.totalExpense * 100).toLocaleString("vi-VN", { maximumFractionDigits: 1 })}% (${money(Math.abs(current.data.totalExpense - previous.data.totalExpense))}) so với kỳ đối chiếu.`}</p></div>
        </div>
      </section>
    </div>
  </div>;
}
