import { useCallback, useEffect, useState } from "react";
import { ArrowDownLeft, ArrowUpRight, Download, Lightbulb, PiggyBank, TrendingUp } from "lucide-react";
import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { analyticsService } from "@/services/analyticsService";
import { transactionService } from "@/services/transactionService";
import { useAuthStore } from "@/stores/useAuthStore";
import type { CashFlowResponse, CategoryExpenseResponse, DashboardSummaryResponse } from "@/types/analytics";
import { getErrorMessage } from "@/lib/errorHandler";
import "../report.css";

type Result<T> = { data?: T; error?: string; loading: boolean };
const money = (value: number) => `${new Intl.NumberFormat("vi-VN").format(value)} ₫`;
const colors = ["var(--chart-1)", "var(--chart-2)", "var(--chart-3)", "var(--chart-4)", "var(--chart-5)"];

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

function Message({ loading, error }: { loading: boolean; error?: string }) {
  return <p role={error ? "alert" : "status"} className="py-10 text-center text-sm text-muted-foreground">{loading ? "Đang tải dữ liệu…" : error}</p>;
}

export default function ReportsContent() {
  const [now] = useState(() => new Date());
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());
  const [categoryPeriod, setCategoryPeriod] = useState<"month" | "year">("month");
  const [exporting, setExporting] = useState(false);
  const ownerId = useAuthStore((state) => state.user?.id);
  const loadSummary = useCallback(() => ownerId ? analyticsService.getDashboardSummary(month, year) : Promise.reject(new Error("Chưa đăng nhập.")), [ownerId, month, year]);
  const loadCashFlow = useCallback(() => ownerId ? analyticsService.getCashFlow(year) : Promise.reject(new Error("Chưa đăng nhập.")), [ownerId, year]);
  const loadCategories = useCallback(() => ownerId ? analyticsService.getCategoryExpenses(undefined, categoryPeriod === "month" ? month : undefined, year) : Promise.reject(new Error("Chưa đăng nhập.")), [ownerId, month, year, categoryPeriod]);
  const summary = useReportData<DashboardSummaryResponse>(loadSummary);
  const cashFlow = useReportData<CashFlowResponse[]>(loadCashFlow);
  const categories = useReportData<CategoryExpenseResponse[]>(loadCategories);
  const totalCategories = categories.data?.reduce((total, item) => total + item.amount, 0) ?? 0;
  const ratio = summary.data && summary.data.totalIncome > 0 ? (summary.data.totalSavings / summary.data.totalIncome) * 100 : null;
  const period = `tháng ${month}/${year}`;

  async function exportExcel() {
    setExporting(true);
    const endDay = new Date(year, month, 0).getDate();
    const prefix = `${year}-${String(month).padStart(2, "0")}`;
    try {
      await transactionService.exportToExcel({ startDate: `${prefix}-01`, endDate: `${prefix}-${endDay}` });
      toast.success("Đã xuất sao kê giao dịch.");
    } catch (error) { toast.error(getErrorMessage(error, "Không thể xuất sao kê giao dịch.")); }
    finally { setExporting(false); }
  }

  const stats = [
    { label: "Tổng thu nhập", value: summary.data && money(summary.data.totalIncome), change: summary.data?.incomeGrowthRate, icon: ArrowDownLeft, tone: "text-emerald-600 bg-emerald-50" },
    { label: "Tổng chi tiêu", value: summary.data && money(summary.data.totalExpense), change: summary.data?.expenseGrowthRate, icon: ArrowUpRight, tone: "text-orange-600 bg-orange-50" },
    { label: "Thu − chi", value: summary.data && money(summary.data.totalSavings), icon: PiggyBank, tone: "text-primary bg-primary/10" },
    { label: "Tỷ lệ tiết kiệm", value: ratio === null ? "—" : `${new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 1 }).format(ratio)}%`, icon: TrendingUp, tone: "text-violet-600 bg-violet-50" },
  ];

  return <div className="report-page mx-auto grid max-w-7xl gap-5">
    <header className="report-header flex flex-wrap items-end justify-between gap-4">
      <div><h1 className="text-2xl font-bold tracking-tight text-foreground">Báo cáo & Phân tích</h1><p className="mt-1 text-sm text-muted-foreground">Hiểu rõ tình hình tài chính qua những con số.</p></div>
      <div className="report-controls flex flex-wrap items-center gap-2">
        <NativeSelect aria-label="Chọn tháng báo cáo" value={month} onChange={(event) => setMonth(Number(event.target.value))}>
          {Array.from({ length: 12 }, (_, index) => <NativeSelectOption key={index + 1} value={index + 1}>Tháng {index + 1}</NativeSelectOption>)}
        </NativeSelect>
        <NativeSelect aria-label="Chọn năm báo cáo" value={year} onChange={(event) => setYear(Number(event.target.value))}>
          {Array.from({ length: 11 }, (_, index) => now.getFullYear() - index).map((item) => <NativeSelectOption key={item} value={item}>{item}</NativeSelectOption>)}
        </NativeSelect>
        <Button variant="outline" onClick={exportExcel} disabled={exporting}><Download data-icon="inline-start" />{exporting ? "Đang xuất…" : "Xuất Excel"}</Button>
      </div>
    </header>
    <section aria-label={`Tổng quan ${period}`} className="report-stats grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      {stats.map(({ label, value, change, icon: Icon, tone }) => <div key={label} className="report-stat rounded-xl border border-border bg-card p-4 shadow-xs">
        <div className="flex items-start gap-3"><span className={`flex size-10 shrink-0 items-center justify-center rounded-lg ${tone}`}><Icon className="size-5" aria-hidden="true" /></span>
          <div className="min-w-0"><p className="text-sm text-muted-foreground">{label}</p><p className="mt-1 break-words text-xl font-bold tabular-nums">{summary.loading ? "Đang tải…" : summary.error ? "—" : value}</p>
            {change !== undefined && !summary.loading ? <p className="mt-1 text-xs text-muted-foreground">{change > 0 ? "+" : ""}{change.toLocaleString("vi-VN")}% so với tháng trước</p> : !summary.loading && <p className="mt-1 text-xs text-muted-foreground">{label === "Thu − chi" ? "Chênh lệch trong tháng" : "Tính trên tổng thu nhập"}</p>}
          </div></div>
      </div>)}
    </section>
    {summary.error && <p role="alert" className="text-sm text-destructive">Không thể tải tổng quan: {summary.error}</p>}
    <section className="report-panel report-flow rounded-xl border border-border bg-card p-5 shadow-xs">
      <div className="flex flex-wrap items-start justify-between gap-3"><div><h2 className="font-bold">Xu hướng dòng tiền</h2><p className="mt-1 text-sm text-muted-foreground">Thu nhập và chi tiêu theo tháng trong năm {year}</p></div>
        <div className="flex gap-4 text-xs text-muted-foreground"><span className="flex items-center gap-1.5"><i className="size-2 rounded-full bg-primary" />Thu nhập</span><span className="flex items-center gap-1.5"><i className="report-expense-legend size-2 rounded-full" />Chi tiêu</span></div></div>
      {cashFlow.loading || cashFlow.error ? <Message loading={cashFlow.loading} error={cashFlow.error} /> : <div className="report-cash-chart mt-5 h-64 w-full" role="img" aria-label={`Biểu đồ thu nhập và chi tiêu 12 tháng năm ${year}`}>
        <ResponsiveContainer width="100%" height="100%"><BarChart data={cashFlow.data} margin={{ top: 5, right: 5, left: 0, bottom: 0 }}><CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="3 3" /><XAxis dataKey="month" tickLine={false} axisLine={false} fontSize={11} /><YAxis width={58} tickLine={false} axisLine={false} fontSize={11} tickFormatter={(value: number) => value >= 1000000 ? `${value / 1000000}tr` : value >= 1000 ? `${value / 1000}k` : `${value}`} /><Tooltip formatter={(value) => money(Number(value))} /><Bar name="Thu nhập" dataKey="income" fill="var(--primary)" radius={[4, 4, 0, 0]} maxBarSize={18} /><Bar name="Chi tiêu" dataKey="expense" fill="var(--chart-2)" radius={[4, 4, 0, 0]} maxBarSize={18} /></BarChart></ResponsiveContainer>
      </div>}
    </section>
    <div className="report-bottom grid gap-5 lg:grid-cols-2">
      <section className="report-panel rounded-xl border border-border bg-card p-5 shadow-xs">
        <div className="flex flex-wrap items-start justify-between gap-2"><div><h2 className="font-bold">Chi tiêu theo danh mục</h2><p className="mt-1 text-sm text-muted-foreground">{categoryPeriod === "month" ? `Tháng ${month}/${year}` : `Năm ${year}`}</p></div>
          <div className="flex rounded-lg bg-muted p-1" aria-label="Kỳ phân tích danh mục"><Button size="sm" variant={categoryPeriod === "month" ? "secondary" : "ghost"} aria-pressed={categoryPeriod === "month"} onClick={() => setCategoryPeriod("month")}>Tháng</Button><Button size="sm" variant={categoryPeriod === "year" ? "secondary" : "ghost"} aria-pressed={categoryPeriod === "year"} onClick={() => setCategoryPeriod("year")}>Năm</Button></div></div>
        {categories.loading || categories.error ? <Message loading={categories.loading} error={categories.error} /> : !categories.data?.length ? <p className="py-12 text-center text-sm text-muted-foreground">Chưa có chi tiêu theo danh mục trong kỳ này.</p> : <div className="mt-4 flex flex-col items-center gap-5 sm:flex-row">
          <div className="report-pie-chart relative h-48 w-48 shrink-0"><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={categories.data} dataKey="amount" nameKey="categoryName" innerRadius={55} outerRadius={82} strokeWidth={0}>{categories.data.map((item, index) => <Cell key={item.categoryId} fill={item.categoryColor || colors[index % colors.length]} />)}</Pie><Tooltip formatter={(value) => money(Number(value))} /></PieChart></ResponsiveContainer><div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center"><span className="text-xs text-muted-foreground">Tổng chi có danh mục</span><strong className="text-sm">{money(totalCategories)}</strong></div></div>
          <ul className="max-h-56 w-full flex-1 divide-y divide-border overflow-y-auto">{categories.data.map((item, index) => <li key={item.categoryId} className="flex items-center gap-2 py-2 text-sm"><span className="size-2 shrink-0 rounded-full" style={{ backgroundColor: item.categoryColor || colors[index % colors.length] }} /><span className="min-w-0 flex-1 truncate">{item.categoryName}</span><span className="tabular-nums text-muted-foreground">{item.percentage.toLocaleString("vi-VN")}%</span><strong className="tabular-nums">{money(item.amount)}</strong></li>)}</ul>
        </div>}
      </section>
      <section className="report-panel rounded-xl border border-border bg-card p-5 shadow-xs"><div className="flex items-center gap-2"><Lightbulb className="size-5 text-primary" aria-hidden="true" /><h2 className="font-bold">Nhận xét từ số liệu</h2></div><p className="mt-1 text-sm text-muted-foreground">Dựa trên dữ liệu trong kỳ đã chọn</p>
        <div className="report-insights mt-5 grid gap-3">{summary.loading ? <Message loading /> : summary.error ? <p className="text-sm text-muted-foreground">Chưa thể nhận xét thu chi.</p> : <div className="rounded-lg bg-muted/60 p-4 text-sm"><strong>Thu − chi trong {period}</strong><p className="mt-1 text-muted-foreground">{summary.data && summary.data.totalSavings >= 0 ? `Bạn còn ${money(summary.data.totalSavings)} sau chi tiêu.` : `Chi tiêu vượt thu nhập ${money(Math.abs(summary.data?.totalSavings ?? 0))}.`}</p></div>}
          {categories.loading ? <Message loading /> : categories.error ? <p className="text-sm text-muted-foreground">Chưa thể nhận xét danh mục.</p> : categories.data?.length ? <div className="rounded-lg bg-muted/60 p-4 text-sm"><strong>Danh mục chi nhiều nhất</strong><p className="mt-1 text-muted-foreground">{categories.data[0].categoryName}: {money(categories.data[0].amount)}, chiếm {categories.data[0].percentage.toLocaleString("vi-VN")}% chi tiêu có danh mục.</p></div> : <p className="text-sm text-muted-foreground">Chưa có dữ liệu danh mục để nhận xét.</p>}</div>
      </section>
    </div>
  </div>;
}
