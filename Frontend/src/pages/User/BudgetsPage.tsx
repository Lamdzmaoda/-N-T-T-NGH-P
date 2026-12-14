import BudgetManageDialog from "@/components/budget/dialog/BudgetManageDialog";
import type { BudgetProgressResponse } from "@/types/budget";
import "@/styles/budget/budget-theme.css";
import { useEffect, useState } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import BudgetCreateDialog from "@/components/budget/dialog/BudgetCreateDialog";
import { AppSidebar } from "@/components/app-sidebar";
import BudgetCard from "@/components/budget/content/BudgetCard";
import DashboardHeader from "@/components/layout/DashboardHeader";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { getErrorMessage } from "@/lib/errorHandler";
import { budgetService } from "@/services/budgetService";

const formatMoney = new Intl.NumberFormat("vi-VN", {
  style: "currency",
  currency: "VND",
});

export default function BudgetsPage() {
  // Mở trang lần đầu thì xem ngân sách của tháng hiện tại.
  const [period, setPeriod] = useState(() => {
    const now = new Date();
    const month = String(now.getMonth() + 1).padStart(2, "0");
    return `${now.getFullYear()}-${month}`;
  });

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
  const budgets = currentResult?.budgets ?? [];
  const retry = () => setReloadCount((count) => count + 1);

  const handleBudgetCreated = (createdPeriod: string) => {
    setCreateOpen(false);
    // Kỳ mới được tải bởi useEffect. Nếu kỳ không đổi thì tải lại tại đây.
    if (createdPeriod !== period) {
      setPeriod(createdPeriod);
    } else {
      retry();
    }
  };

  const totalLimit = budgets.reduce((sum, budget) => sum + budget.limit, 0);
  const totalSpent = budgets.reduce((sum, budget) => sum + budget.spent, 0);
  const remaining = totalLimit - totalSpent;
  const isOverBudget = remaining < 0;

  return (
    <SidebarProvider>
      <AppSidebar />
      <SidebarInset className="budget-theme flex h-screen flex-col overflow-hidden bg-background">
        <DashboardHeader />

        {/* Header dùng chung ở trên, nội dung trang cuộn ở vùng này. */}
        <main className="min-h-0 min-w-0 flex-1 space-y-3 overflow-y-auto overscroll-contain p-3 md:space-y-4 md:p-6">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-foreground">Ngân sách</h1>
              <p className="mt-0.5 hidden text-xs text-muted-foreground md:block">
                Kiểm soát chi tiêu và bám sát kế hoạch hàng tháng.
              </p>
            </div>

            <Button
              type="button"
              onClick={() => setCreateOpen(true)}
              className="h-10 shrink-0 gap-1.5 rounded-lg px-3 font-semibold"
            >
              <Plus className="size-4" aria-hidden="true" /> Tạo ngân sách
            </Button>
          </div>

          <label className="flex items-center gap-3 text-xs font-medium text-muted-foreground">
            <span className="shrink-0">Tháng áp dụng</span>
            <input
              type="month"
              required
              value={period}
              onChange={(event) => {
                if (event.target.value) {
                  setPeriod(event.target.value);
                  retry();
                }
              }}
              className="h-10 w-full min-w-0 flex-1 rounded-lg border border-input bg-card px-2 text-sm text-foreground focus-visible:outline-2 focus-visible:outline-ring md:max-w-56 dark:scheme-dark"
            />
          </label>

          {currentResult && !currentResult.error && budgets.length > 0 && (
            <dl aria-label="Tổng quan ngân sách" className="grid min-w-0 grid-cols-2 overflow-hidden rounded-xl border border-border bg-card text-card-foreground md:grid-cols-3">
              <div className={`col-span-2 min-w-0 border-b border-border px-3 py-2.5 md:col-span-1 md:border-r md:border-b-0 md:p-4 ${isOverBudget ? "bg-destructive/10" : "bg-muted/50"}`}>
                <dt className="text-xs font-medium text-muted-foreground">
                  {isOverBudget ? "Vượt tổng ngân sách" : "Tổng còn lại"}
                </dt>
                <dd className={`mt-0.5 text-xl font-bold break-words tabular-nums ${isOverBudget ? "text-destructive" : "text-foreground"}`}>
                  {formatMoney.format(Math.abs(remaining))}
                </dd>
              </div>
              <div className="min-w-0 border-r border-border px-3 py-2 md:p-4">
                <dt className="text-xs text-muted-foreground">Tổng ngân sách</dt>
                <dd className="mt-0.5 text-sm font-semibold break-words tabular-nums">
                  {formatMoney.format(totalLimit)}
                </dd>
              </div>
              <div className="min-w-0 px-3 py-2 md:p-4">
                <dt className="text-xs text-muted-foreground">Đã chi tiêu</dt>
                <dd className="mt-0.5 text-sm font-semibold break-words tabular-nums">
                  {formatMoney.format(totalSpent)}
                </dd>
              </div>
            </dl>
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
          ) : (
            <>

              {/* Dùng dữ liệu của kỳ đang xem để render một thẻ cho mỗi danh mục. */}
              {budgets.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  Chưa có ngân sách trong tháng này.
                </p>
              ) : (
                <section aria-label="Ngân sách theo danh mục" className="grid items-start gap-3 lg:grid-cols-2 xl:grid-cols-3">
                  {budgets.map((budget) => (
                    <BudgetCard
                      key={budget.id}
                      budget={budget}
                      month={month}
                      onManage={(action) => setSelected({ budget, action })}
                    />
                  ))}
                </section>
              )}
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
