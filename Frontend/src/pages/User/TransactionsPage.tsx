import { useEffect, useState } from "react";
import { AppSidebar } from "@/components/app-sidebar";
import DashboardHeader from "@/components/layout/DashboardHeader";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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
  const [calendarDate, setCalendarDate] = useState<string>();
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

  const [confirmDeleteTx, setConfirmDeleteTx] = useState<Transaction | null>(null);

  const handleDelete = (tx: Transaction) => {
    setConfirmDeleteTx(tx);
  };

  const confirmDeleteTransaction = async () => {
    if (!confirmDeleteTx) return;
    await deleteTransaction(confirmDeleteTx.id);
    setConfirmDeleteTx(null);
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
      <SidebarInset className="h-screen min-w-0 overflow-hidden flex flex-col bg-background">
        <DashboardHeader />

        {/* Container cố định chiều cao màn hình, chỉ Table rows cuộn bên trong */}
        <div className={cn("dash-enter flex-1 min-h-0 flex flex-col p-3 md:px-6 md:py-4 gap-3 max-w-7xl w-full mx-auto",
          view === "calendar" ? "overflow-hidden" : "overflow-y-auto lg:overflow-y-hidden")}>
          {/* 1. Header trang (ghim cố định) */}
          <div className="shrink-0 flex flex-col gap-4 lg:flex-row lg:items-center">
            <div className={cn("min-w-0", view === "list" ? "lg:w-1/4 lg:shrink-0" : "flex w-full flex-wrap items-center justify-between gap-2")}>
              <h1 className="text-2xl font-bold tracking-tight text-foreground">
                Giao dịch
              </h1>
              {view === "list" && <p className="mt-0.5 hidden text-xs text-muted-foreground sm:block">
                Theo dõi, lọc đa tiêu chí, đối soát số dư và xuất sao kê Excel mọi khoản thu chi.
              </p>}
              <div data-tour="tx-view" className={cn("inline-flex gap-1 rounded-lg bg-muted p-1", view === "list" && "mt-3")} aria-label="Chế độ xem giao dịch">
                <Button size="sm" variant={view === "list" ? "default" : "ghost"} aria-pressed={view === "list"} onClick={() => setView("list")}>Danh sách</Button>
                <Button size="sm" variant={view === "calendar" ? "default" : "ghost"} aria-pressed={view === "calendar"} onClick={() => setView("calendar")}>Lịch tài chính</Button>
              </div>
            </div>

            {view === "list" && <>
            <dl data-tour="tx-summary" className="grid min-w-0 flex-1 grid-cols-3 gap-2 rounded-xl bg-muted p-3 sm:gap-0 sm:px-5 sm:py-4">
              <div className="min-w-0 sm:pr-4">
                <dt className="text-xs font-medium text-muted-foreground">Tổng thu tháng {month}/{year}</dt>
                <dd className="mt-1 break-all text-sm font-bold tabular-nums text-success sm:text-xl">{summaryLoading ? "Đang tải…" : summaryError || !monthlySummary ? "Không tải được" : `+${formatCurrency(monthlySummary.totalIncome)}`}</dd>
              </div>
              <div className="min-w-0 sm:border-l sm:border-border sm:px-4">
                <dt className="text-xs font-medium text-muted-foreground">Tổng chi tháng {month}/{year}</dt>
                <dd className="mt-1 break-all text-sm font-bold tabular-nums text-destructive sm:text-xl">{summaryLoading ? "Đang tải…" : summaryError || !monthlySummary ? "Không tải được" : `-${formatCurrency(monthlySummary.totalExpense)}`}</dd>
              </div>
              <div className="min-w-0 sm:border-l sm:border-border sm:pl-4">
                <dt className="text-xs font-medium text-muted-foreground">Chênh lệch tháng {month}/{year}</dt>
                <dd className={cn("mt-1 break-all text-sm font-bold tabular-nums sm:text-xl", monthlySummary && monthlySummary.totalSavings < 0 ? "text-destructive" : "text-primary")}>
                  {summaryLoading ? "Đang tải…" : summaryError || !monthlySummary ? "Không tải được" : `${monthlySummary.totalSavings >= 0 ? "+" : ""}${formatCurrency(monthlySummary.totalSavings)}`}
                </dd>
              </div>
            </dl>

            <div data-tour="tx-export" className="flex flex-wrap items-center gap-1 lg:w-36 lg:shrink-0 lg:flex-col lg:items-stretch lg:justify-center">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setTrashOpen(true)}
                className="h-8 gap-1.5 text-xs border-border text-foreground hover:bg-accent lg:order-3"
              >
                <Trash2 className="size-3.5 text-muted-foreground" />
                Thùng rác
              </Button>

              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={exporting}
                onClick={exportExcel}
                className="h-8 gap-1.5 text-xs border-success/30 bg-success/5 text-success hover:bg-success/10 hover:text-success lg:order-2"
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
                data-tour="tx-add"
                onClick={() => { setCalendarDate(undefined); setAddOpen(true); }}
                className="hidden h-8 gap-1.5 bg-primary text-xs font-medium text-primary-foreground shadow-xs hover:bg-primary/90 md:inline-flex lg:order-1"
              >
                <Plus className="size-4" />
                Thêm giao dịch
              </Button>
            </div>
            </>}
          </div>

          {/* 3. Thanh Bộ lọc đa tiêu chí (ghim cố định) */}
          {view === "list" && <TransactionFilterBar />}

          {/* 4. Bảng dữ liệu 6 cột (cuộn độc lập phần thân) */}
          {view === "list" ? <TransactionTable
            onViewDetail={handleViewDetail}
            onEdit={handleEdit}
            onDelete={handleDelete}
          /> : <TransactionCalendar key={ownerId} onViewDetail={handleViewDetail} revision={transactionPage}
            onAdd={date => { setCalendarDate(date); setAddOpen(true); }} />}
        </div>
      </SidebarInset>

      {/* Modal Thêm giao dịch */}
      <AddTransactionModal open={addOpen} onOpenChange={setAddOpen} initialDate={calendarDate} />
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
      <Dialog
        open={!!confirmDeleteTx}
        onOpenChange={(open) => !open && setConfirmDeleteTx(null)}
      >
        <DialogContent className="border-border bg-card sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-foreground">Chuyển vào thùng rác</DialogTitle>
            <DialogDescription className="text-muted-foreground">
              Bạn muốn chuyển giao dịch &ldquo;{confirmDeleteTx?.note || confirmDeleteTx?.categoryName || "này"}&rdquo; vào thùng rác và hoàn lại số dư ví?
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirmDeleteTx(null)}>
              Hủy
            </Button>
            <Button variant="destructive" onClick={confirmDeleteTransaction}>
              Chuyển vào thùng rác
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </SidebarProvider>
  );
};

export default TransactionsPage;
