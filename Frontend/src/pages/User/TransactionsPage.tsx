import { useEffect, useState } from "react";
import { AppSidebar } from "@/components/app-sidebar";
import DashboardHeader from "@/components/layout/DashboardHeader";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { Button } from "@/components/ui/button";
import { useTransactionStore } from "@/stores/useTransactionStore";
import { useAuthStore } from "@/stores/useAuthStore";
import { analyticsService } from "@/services/analyticsService";
import type { DashboardSummaryResponse } from "@/types/analytics";
import { TransactionFilterBar } from "@/components/transaction/content/TransactionFilterBar";
import { TransactionTable } from "@/components/transaction/content/TransactionTable";
import { TransactionCalendar } from "@/components/transaction/content/TransactionCalendar";
import AddTransactionModal from "@/components/transaction/dialog/AddTransactionModal";
import type { Transaction } from "@/types/transaction";
import { cn } from "@/lib/utils";
import {
  FileSpreadsheet,
  Loader2,
  Plus,
  Trash2,
} from "lucide-react";
import { TransactionDetailDialog } from "@/components/transaction/dialog/TransactionDetailDialog";
import { TransactionEditDialog } from "@/components/transaction/dialog/TransactionEditDialog";
import { TransactionTrashDialog } from "@/components/transaction/dialog/TransactionTrashDialog";

const TransactionsPage = () => {
  const {
    transactionPage,
    exporting,
    fetchTransactions,
    deleteTransaction,
    exportExcel,
  } = useTransactionStore();

  const [addOpen, setAddOpen] = useState(false);
  const [trashOpen, setTrashOpen] = useState(false);
  const [view, setView] = useState<"list" | "calendar">("list");
  const [detailTx, setDetailTx] = useState<Transaction | null>(null);
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);
  const ownerId = useAuthStore((state) => state.user?.id);
  const [openedAt] = useState(() => new Date());
  const month = openedAt.getMonth() + 1;
  const year = openedAt.getFullYear();
  const [summaryResult, setSummaryResult] = useState<{
    ownerId: string; page: typeof transactionPage; data?: DashboardSummaryResponse; error?: boolean;
  }>();
  const summaryLoading = !summaryResult || summaryResult.ownerId !== ownerId || summaryResult.page !== transactionPage;
  const monthlySummary = summaryLoading ? undefined : summaryResult.data;
  const summaryError = !summaryLoading && summaryResult.error;

  useEffect(() => {
    fetchTransactions(0);
  }, [fetchTransactions]);

  useEffect(() => {
    let active = true;
    if (!ownerId) return;
    analyticsService.getDashboardSummary(month, year)
      .then((data) => { if (active) setSummaryResult({ ownerId, page: transactionPage, data }); })
      .catch(() => { if (active) setSummaryResult({ ownerId, page: transactionPage, error: true }); });
    return () => { active = false; };
  }, [ownerId, month, year, transactionPage]);

  const formatCurrency = (val: number) =>
    new Intl.NumberFormat("vi-VN", {
      style: "currency",
      currency: "VND",
    }).format(val);

  const handleDelete = async (tx: Transaction) => {
    const confirmed = window.confirm(
      `Bạn muốn chuyển giao dịch "${tx.note || tx.categoryName || "này"}" vào thùng rác và hoàn lại số dư ví?`
    );
    if (!confirmed) return;
    await deleteTransaction(tx.id);
  };

  const handleViewDetail = (tx: Transaction) => {
    setDetailTx(tx);
  };

  const handleEdit = (tx: Transaction) => {
    setEditingTx(tx);
  };

  return (
    <SidebarProvider>
      <AppSidebar />
      <SidebarInset className="h-screen overflow-hidden flex flex-col bg-slate-50/60">
        <DashboardHeader />

        {/* Container cố định chiều cao màn hình, chỉ Table rows cuộn bên trong */}
        <div className="flex-1 min-h-0 flex flex-col overflow-y-auto p-4 md:px-6 md:py-4 gap-3 max-w-7xl w-full mx-auto lg:overflow-y-hidden">
          {/* 1. Header trang (ghim cố định) */}
          <div className="shrink-0 flex flex-col gap-4 lg:flex-row lg:items-center">
            <div className="min-w-0 lg:w-1/4 lg:shrink-0">
              <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                Giao dịch
              </h1>
              <p className="text-xs text-slate-500 mt-0.5">
                Theo dõi, lọc đa tiêu chí, đối soát số dư và xuất sao kê Excel mọi khoản thu chi.
              </p>
              <div className="mt-3 inline-flex gap-1 rounded-lg bg-muted p-1" aria-label="Chế độ xem giao dịch">
                <Button size="sm" variant={view === "list" ? "default" : "ghost"} aria-pressed={view === "list"} onClick={() => setView("list")}>Danh sách</Button>
                <Button size="sm" variant={view === "calendar" ? "default" : "ghost"} aria-pressed={view === "calendar"} onClick={() => setView("calendar")}>Lịch</Button>
              </div>
            </div>

            <dl className="grid min-w-0 flex-1 grid-cols-1 gap-4 rounded-xl bg-slate-100/80 px-5 py-4 sm:grid-cols-3 sm:gap-0">
              <div className="min-w-0 sm:pr-4">
                <dt className="text-xs font-medium text-slate-500">Tổng thu tháng {month}/{year}</dt>
                <dd className="mt-2 break-words text-xl font-bold tabular-nums text-emerald-600">{summaryLoading ? "Đang tải…" : summaryError || !monthlySummary ? "Không tải được" : `+${formatCurrency(monthlySummary.totalIncome)}`}</dd>
              </div>
              <div className="min-w-0 sm:border-l sm:border-slate-200 sm:px-4">
                <dt className="text-xs font-medium text-slate-500">Tổng chi tháng {month}/{year}</dt>
                <dd className="mt-2 break-words text-xl font-bold tabular-nums text-rose-600">{summaryLoading ? "Đang tải…" : summaryError || !monthlySummary ? "Không tải được" : `-${formatCurrency(monthlySummary.totalExpense)}`}</dd>
              </div>
              <div className="min-w-0 sm:border-l sm:border-slate-200 sm:pl-4">
                <dt className="text-xs font-medium text-slate-500">Chênh lệch tháng {month}/{year}</dt>
                <dd className={cn("mt-2 break-words text-xl font-bold tabular-nums", monthlySummary && monthlySummary.totalSavings < 0 ? "text-rose-600" : "text-blue-600")}>
                  {summaryLoading ? "Đang tải…" : summaryError || !monthlySummary ? "Không tải được" : `${monthlySummary.totalSavings >= 0 ? "+" : ""}${formatCurrency(monthlySummary.totalSavings)}`}
                </dd>
              </div>
            </dl>

            <div className="flex flex-wrap items-center gap-1 lg:w-36 lg:shrink-0 lg:flex-col lg:items-stretch lg:justify-center">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setTrashOpen(true)}
                className="h-8 gap-1.5 text-xs border-slate-200 text-slate-700 hover:bg-slate-100 lg:order-3"
              >
                <Trash2 className="size-3.5 text-slate-500" />
                Thùng rác
              </Button>

              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={exporting}
                onClick={exportExcel}
                className="h-8 gap-1.5 text-xs border-emerald-200 bg-emerald-50/70 text-emerald-700 hover:bg-emerald-100 hover:text-emerald-800 lg:order-2"
              >
                {exporting ? (
                  <Loader2 className="size-3.5 animate-spin" />
                ) : (
                  <FileSpreadsheet className="size-3.5" />
                )}
                Xuất Excel
              </Button>

              <Button
                type="button"
                size="sm"
                onClick={() => setAddOpen(true)}
                className="h-8 gap-1.5 text-xs bg-blue-600 hover:bg-blue-700 text-white font-medium shadow-xs shadow-blue-500/20 lg:order-1"
              >
                <Plus className="size-4" />
                Thêm giao dịch
              </Button>
            </div>
          </div>

          {/* 3. Thanh Bộ lọc đa tiêu chí (ghim cố định) */}
          {view === "list" && <TransactionFilterBar />}

          {/* 4. Bảng dữ liệu 6 cột (cuộn độc lập phần thân) */}
          {view === "list" ? <TransactionTable
            onViewDetail={handleViewDetail}
            onEdit={handleEdit}
            onDelete={handleDelete}
          /> : <TransactionCalendar onViewDetail={handleViewDetail} revision={transactionPage} />}
        </div>
      </SidebarInset>

      {/* Modal Thêm giao dịch */}
      <AddTransactionModal open={addOpen} onOpenChange={setAddOpen} />
      <TransactionDetailDialog
        transaction={detailTx}
        open={!!detailTx}
        onOpenChange={(open) => !open && setDetailTx(null)}
        onEdit={(tx) => setEditingTx(tx)}
      />
      <TransactionEditDialog
        transaction={editingTx}
        open={!!editingTx}
        onOpenChange={(open) => !open && setEditingTx(null)}
      />
      <TransactionTrashDialog
        open={trashOpen}
        onOpenChange={setTrashOpen}
      />
    </SidebarProvider>
  );
};

export default TransactionsPage;
