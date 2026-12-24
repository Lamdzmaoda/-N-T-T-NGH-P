import BudgetManageDialog from "@/components/budget/dialog/BudgetManageDialog";
import type { BudgetProgressResponse } from "@/types/budget";
import "@/styles/budget/budget-theme.css";
import { useEffect, useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import BudgetCreateDialog from "@/components/budget/dialog/BudgetCreateDialog";
import { AppSidebar } from "@/components/app-sidebar";
import BudgetCard from "@/components/budget/content/BudgetCard";
import DashboardHeader from "@/components/layout/DashboardHeader";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { getErrorMessage } from "@/lib/errorHandler";
import { budgetService } from "@/services/budgetService";
import { cn } from "@/lib/utils";

const formatMoney = new Intl.NumberFormat("vi-VN", {
  style: "currency",
  currency: "VND",
});

type StatusFilter = "ALL" | "EXCEEDED" | "WARNING" | "SAFE";

function shiftPeriod(period: string, deltaMonths: number): string {
  const [y, m] = period.split("-").map(Number);
  const date = new Date(y, m - 1 + deltaMonths, 1);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

export default function BudgetsPage() {
  // Mở trang lần đầu thì xem ngân sách của tháng hiện tại.
  const [period, setPeriod] = useState(() => {
    const now = new Date();
    const month = String(now.getMonth() + 1).padStart(2, "0");
    return `${now.getFullYear()}-${month}`;
  });
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("ALL");

  const [selected, setSelected] = useState<{
    budget: BudgetProgressResponse;
    action: "edit" | "delete";
  } | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [reloadCount, setReloadCount] = useState(0);
  const [result, setResult] = useState<{
    period: string;
    reloadCount: number;
    budgets: BudgetProgressResponse[];
    error: string | null;
  } | null>(null);
  const [year, month] = period.split("-").map(Number);

  // Màn này giữ kết quả theo kỳ riêng vì WebSocket cập nhật store cho tháng hiện tại.
  useEffect(() => {
    let active = true;

    const loadBudgets = async () => {
      try {
        const budgets = await budgetService.getBudgetProgress(month, year);
        if (active) setResult({ period, reloadCount, budgets, error: null });
      } catch (error) {
        if (active) {
          setResult({
            period,
            reloadCount,
            budgets: [],
            error: getErrorMessage(error, "Không thể tải ngân sách."),
          });
        }
      }
    };

    void loadBudgets();
    // Bỏ qua phản hồi cũ khi người dùng đổi kỳ hoặc rời trang.
    return () => { active = false; };
  }, [month, period, reloadCount, year]);

  const currentResult = result?.period === period && result.reloadCount === reloadCount
    ? result
    : null;
  const budgets = useMemo(() => currentResult?.budgets ?? [], [currentResult]);
  const retry = () => setReloadCount((count) => count + 1);

  const handleChangePeriod = (nextPeriod: string) => {
    setPeriod(nextPeriod);
    setStatusFilter("ALL");
    retry();
  };

  const handleBudgetCreated = (createdPeriod: string) => {
    setCreateOpen(false);
    // Kỳ mới được tải bởi useEffect. Nếu kỳ không đổi thì tải lại tại đây.
    if (createdPeriod !== period) {
      setPeriod(createdPeriod);
      setStatusFilter("ALL");
    } else {
      retry();
    }
  };

  const totalLimit = budgets.reduce((sum, budget) => sum + budget.limit, 0);
  const totalSpent = budgets.reduce((sum, budget) => sum + budget.spent, 0);
  const remaining = totalLimit - totalSpent;
  const isOverBudget = remaining < 0;
  const totalPercent = totalLimit > 0 ? Math.round((totalSpent / totalLimit) * 100) : 0;
  const isTotalWarning = !isOverBudget && totalPercent >= 80;

  const counts = useMemo(() => {
    let exceeded = 0;
    let warning = 0;
    let safe = 0;
    for (const b of budgets) {
      if (b.isExceeded) exceeded += 1;
      else if (b.percent >= 80) warning += 1;
      else safe += 1;
    }
    return { all: budgets.length, exceeded, warning, safe };
  }, [budgets]);

  const filteredBudgets = useMemo(() => {
    if (statusFilter === "ALL") return budgets;
    if (statusFilter === "EXCEEDED") return budgets.filter((b) => b.isExceeded);
    if (statusFilter === "WARNING") return budgets.filter((b) => !b.isExceeded && b.percent >= 80);
    return budgets.filter((b) => !b.isExceeded && b.percent < 80);
  }, [budgets, statusFilter]);

  const filterChips: { key: StatusFilter; label: string; count: number }[] = [
    { key: "ALL", label: "Tất cả", count: counts.all },
    { key: "EXCEEDED", label: "Vượt mức", count: counts.exceeded },
    { key: "WARNING", label: "Sắp vượt", count: counts.warning },
    { key: "SAFE", label: "An toàn", count: counts.safe },
  ];

  const summaryHint = counts.exceeded > 0
    ? `${counts.exceeded}/${counts.all} danh mục đã vượt hạn mức${counts.warning > 0 ? `, ${counts.warning} sắp vượt` : ""}`
    : counts.warning > 0
      ? `${counts.warning}/${counts.all} danh mục sắp chạm hạn mức`
      : `Tất cả ${counts.all} danh mục đang trong vùng an toàn`;

  return (
    <SidebarProvider>
      <AppSidebar />
      <SidebarInset className="budget-theme flex h-screen flex-col overflow-hidden bg-background">
        <DashboardHeader />

        {/* Header dùng chung ở trên, nội dung trang cuộn ở vùng này. */}
        <main className="dash-enter mx-auto min-h-0 w-full max-w-6xl flex-1 space-y-4 overflow-y-auto overscroll-contain p-4 md:space-y-5 md:p-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-foreground">Ngân sách</h1>
              <p className="mt-0.5 hidden text-xs text-muted-foreground sm:block">
                Kiểm soát chi tiêu và bám sát kế hoạch hàng tháng.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div data-tour="budget-month" className="inline-flex h-10 items-center gap-1 rounded-lg border border-border bg-card p-1">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="size-8 rounded-md"
                  aria-label="Tháng trước"
                  onClick={() => handleChangePeriod(shiftPeriod(period, -1))}
                >
                  <ChevronLeft className="size-4" aria-hidden="true" />
                </Button>
                <span className="min-w-28 px-2 text-center text-xs font-semibold tabular-nums text-foreground">
                  Tháng {month}, {year}
                </span>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="size-8 rounded-md"
                  aria-label="Tháng sau"
                  onClick={() => handleChangePeriod(shiftPeriod(period, 1))}
                >
                  <ChevronRight className="size-4" aria-hidden="true" />
                </Button>
              </div>

              <Button
                type="button"
                data-tour="budget-add"
                onClick={() => setCreateOpen(true)}
                className="h-10 shrink-0 gap-1.5 rounded-lg px-3.5 font-semibold"
              >
                <Plus className="size-4" aria-hidden="true" /> Tạo ngân sách
              </Button>
            </div>
          </div>

          {currentResult && !currentResult.error && budgets.length > 0 && (
            <section
              data-tour="budget-summary"
              aria-label="Tổng quan ngân sách"
              className="rounded-2xl border border-border bg-card p-4 text-card-foreground sm:p-5"
            >
              <dl className="grid grid-cols-1 gap-4 sm:grid-cols-3 sm:gap-0">
                <div className="min-w-0 sm:pr-5">
                  <dt className="text-xs font-medium text-muted-foreground">Tổng ngân sách</dt>
                  <dd className="mt-1 break-words text-xl font-bold tabular-nums text-foreground sm:text-2xl">
                    {formatMoney.format(totalLimit)}
                  </dd>
                </div>
                <div className="min-w-0 sm:border-l sm:border-border sm:px-5">
                  <dt className="text-xs font-medium text-muted-foreground">Đã chi tiêu</dt>
                  <dd className="mt-1 break-words text-xl font-bold tabular-nums text-foreground sm:text-2xl">
                    {formatMoney.format(totalSpent)}
                  </dd>
                </div>
                <div className="min-w-0 sm:border-l sm:border-border sm:pl-5">
                  <dt className="text-xs font-medium text-muted-foreground">
                    {isOverBudget ? "Vượt tổng ngân sách" : "Còn lại"}
                  </dt>
                  <dd className="mt-1 flex flex-wrap items-baseline gap-2">
                    <span
                      className={cn(
                        "break-words text-xl font-bold tabular-nums sm:text-2xl",
                        isOverBudget ? "text-destructive" : isTotalWarning ? "text-warning" : "text-success"
                      )}
                    >
                      {formatMoney.format(Math.abs(remaining))}
                    </span>
                    <span
                      className={cn(
                        "rounded-full px-2 py-0.5 text-xs font-semibold tabular-nums",
                        isOverBudget
                          ? "bg-destructive/15 text-destructive"
                          : isTotalWarning
                            ? "bg-warning/15 text-warning"
                            : "bg-success/15 text-success"
                      )}
                    >
                      {totalPercent}%
                    </span>
                  </dd>
                </div>
              </dl>

              <div className="mt-4 space-y-2">
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-muted">
                  <div
                    className={cn(
                      "h-full rounded-full transition-all duration-300",
                      isOverBudget ? "bg-destructive" : isTotalWarning ? "bg-warning" : "bg-success"
                    )}
                    style={{ width: `${Math.min(100, Math.max(0, totalPercent))}%` }}
                  />
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
                  <span>{summaryHint}</span>
                  <span className="font-medium tabular-nums">{totalPercent}% tổng hạn mức</span>
                </div>
              </div>
            </section>
          )}

          {!currentResult ? (
            <p role="status" className="text-sm text-muted-foreground">
              Đang tải ngân sách…
            </p>
          ) : currentResult.error ? (
            <div className="space-y-3 rounded-xl border border-border bg-card p-4">
              <p role="alert" className="text-sm text-destructive">{currentResult.error}</p>
              <Button type="button" variant="outline" onClick={retry}>Thử lại</Button>
            </div>
          ) : budgets.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-border bg-card/40 py-14 text-center">
              <p className="text-sm font-semibold text-foreground">
                Chưa có ngân sách trong tháng {month}/{year}.
              </p>
              <p className="text-xs text-muted-foreground">
                Thiết lập hạn mức để theo dõi chi tiêu từng danh mục rõ ràng hơn.
              </p>
              <Button type="button" size="sm" onClick={() => setCreateOpen(true)}>
                <Plus className="mr-1.5 size-4" aria-hidden="true" /> Tạo ngân sách đầu tiên
              </Button>
            </div>
          ) : (
            <>
              <div data-tour="budget-filters" className="flex flex-wrap items-center gap-2">
                {filterChips.map((chip) => {
                  const active = statusFilter === chip.key;
                  return (
                    <button
                      key={chip.key}
                      type="button"
                      onClick={() => setStatusFilter(chip.key)}
                      className={cn(
                        "rounded-full border px-3 py-1 text-xs font-medium transition-colors",
                        active
                          ? "border-primary bg-primary text-primary-foreground"
                          : "border-border bg-card text-muted-foreground hover:border-primary/40 hover:text-foreground"
                      )}
                    >
                      {chip.label} ({chip.count})
                    </button>
                  );
                })}
              </div>

              <section aria-label="Ngân sách theo danh mục" className="dash-enter grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {filteredBudgets.map((budget) => (
                  <BudgetCard
                    key={budget.id}
                    budget={budget}
                    month={month}
                    onManage={(action) => setSelected({ budget, action })}
                  />
                ))}

                <button
                  type="button"
                  onClick={() => setCreateOpen(true)}
                  className="flex min-h-40 flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-border bg-transparent p-4 text-center text-muted-foreground transition-colors hover:border-primary hover:text-primary"
                >
                  <span className="grid size-9 place-items-center rounded-full border border-dashed border-current">
                    <Plus className="size-4" aria-hidden="true" />
                  </span>
                  <span className="text-xs font-semibold">Thêm ngân sách mới</span>
                </button>
              </section>
            </>
          )}
        </main>
      </SidebarInset>
      {selected && (
        <BudgetManageDialog
          budget={selected.budget}
          action={selected.action}
          onClose={() => setSelected(null)}
          onSaved={() => {
            setSelected(null);
            // Tải lại đúng kỳ đang xem sau khi backend lưu thành công.
            retry();
          }}
        />
      )}
      {createOpen && (
        <BudgetCreateDialog
          period={period}
          onClose={() => setCreateOpen(false)}
          onCreated={handleBudgetCreated}
        />
      )}
    </SidebarProvider>
  );
}
