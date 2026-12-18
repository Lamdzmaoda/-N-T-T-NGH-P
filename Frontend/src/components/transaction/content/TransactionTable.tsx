import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import {
  TableHeader,
  TableBody,
  TableHead,
  TableRow,
  TableCell,
} from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { useTransactionStore } from "@/stores/useTransactionStore";
import { renderCategoryIcon } from "@/components/admin/content/CategoryTable";
import type { Transaction } from "@/types/transaction";
import { cn } from "@/lib/utils";
import {
  ArrowLeftRight,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Eye,
  MoreHorizontal,
  Paperclip,
  Pencil,
  ReceiptText,
  Trash2,
} from "lucide-react";

interface TransactionTableProps {
  onViewDetail: (tx: Transaction) => void;
  onEdit: (tx: Transaction) => void;
  onDelete: (tx: Transaction) => void;
}

export const TransactionTable = ({
  onViewDetail,
  onEdit,
  onDelete,
}: TransactionTableProps) => {
  const { transactionPage, loading, filters, setFilters, fetchTransactions } =
    useTransactionStore();

  const transactions = transactionPage?.content || [];
  const totalElements = transactionPage?.totalElements || 0;
  const totalPages = transactionPage?.totalPages || 1;
  const currentPage = filters.page ?? 0;
  const pageSize = filters.size ?? 10;

  const formatCurrency = (val: number) =>
    new Intl.NumberFormat("vi-VN", {
      style: "currency",
      currency: "VND",
    }).format(val);

  const formatDateTime = (dateStr?: string) => {
    if (!dateStr) return "-";
    const d = new Date(dateStr);
    return (
      d.toLocaleDateString("vi-VN", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
      }) +
      " • " +
      d.toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" })
    );
  };

  return (
    <Card className="flex min-h-48 flex-1 flex-col gap-0 overflow-hidden rounded-2xl border border-border bg-card py-0 shadow-xs lg:min-h-0">
      {/* Vùng cuộn duy nhất cho bảng dữ liệu (Tuân thủ Rule 2 AGENTS.md) */}
      <div className="min-h-0 flex-1 overflow-y-auto">
        <div className="lg:hidden">
          {loading ? <div role="status" aria-label="Đang tải giao dịch" className="space-y-2 p-3">
            {Array.from({ length: 3 }, (_, index) => <Skeleton key={index} className="h-14 w-full" />)}
          </div> : transactions.length === 0 ? (
            <p className="p-5 text-center text-sm text-muted-foreground">Không tìm thấy giao dịch nào.</p>
          ) : (
            <ul className="divide-y divide-border">
              {transactions.map(tx => {
                const income = tx.type === "INCOME";
                const transfer = tx.type === "TRANSFER";
                const title = tx.note || (transfer ? "Chuyển tiền nội bộ" : tx.categoryName || "Giao dịch");
                const wallet = transfer && tx.destinationWalletName ? `${tx.walletName} → ${tx.destinationWalletName}` : tx.walletName;
                return (
                  <li key={tx.id} className="flex items-center gap-1 p-2">
                    <button type="button" onClick={() => onViewDetail(tx)}
                      className="flex min-h-11 min-w-0 flex-1 items-start justify-between gap-2 rounded-lg p-1.5 text-left hover:bg-muted">
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold">{title}</span>
                        <span className="block truncate text-xs text-muted-foreground">{wallet}</span>
                        <span className="block text-xs text-muted-foreground">{formatDateTime(tx.transactionDate)}</span>
                      </span>
                      <span className={cn("max-w-32 shrink-0 break-all text-right text-sm font-semibold tabular-nums",
                        transfer ? "text-primary" : income ? "text-success" : "text-destructive")}>
                        {income ? "+" : transfer ? "" : "−"}{formatCurrency(tx.amount)}
                      </span>
                    </button>
                    <DropdownMenu>
                      <DropdownMenuTrigger aria-label={`Thao tác với ${title}`} className="grid size-11 shrink-0 place-items-center rounded-lg text-muted-foreground hover:bg-muted">
                        <MoreHorizontal className="size-5" aria-hidden="true" />
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem className="min-h-11" onClick={() => onViewDetail(tx)}><Eye />Xem chi tiết</DropdownMenuItem>
                        <DropdownMenuItem className="min-h-11" onClick={() => onEdit(tx)}><Pencil />Chỉnh sửa</DropdownMenuItem>
                        <DropdownMenuItem className="min-h-11" variant="destructive" onClick={() => onDelete(tx)}><Trash2 />Chuyển vào thùng rác</DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
        <table className="hidden w-full caption-bottom text-xs lg:table">
          <TableHeader className="sticky top-0 z-10 border-b border-border bg-muted/60 backdrop-blur-xs">
            <TableRow className="hover:bg-muted/60">
              <TableHead className="text-[11px] font-bold text-slate-500 uppercase tracking-wider w-[28%]">
                Giao dịch
              </TableHead>
              <TableHead className="text-[11px] font-bold text-slate-500 uppercase tracking-wider w-[15%]">
                Danh mục
              </TableHead>
              <TableHead className="text-[11px] font-bold text-slate-500 uppercase tracking-wider w-[19%]">
                Ví thanh toán
              </TableHead>
              <TableHead className="text-[11px] font-bold text-slate-500 uppercase tracking-wider w-[14%]">
                Thời gian
              </TableHead>
              <TableHead className="text-[11px] font-bold text-slate-500 uppercase tracking-wider text-right w-[14%]">
                Số tiền & Số dư
              </TableHead>
              <TableHead className="text-[11px] font-bold text-slate-500 uppercase tracking-wider text-right w-[10%]">
                Thao tác
              </TableHead>
            </TableRow>
          </TableHeader>

          <TableBody>
            {loading ? (
              Array.from({ length: 5 }).map((_, idx) => (
                <TableRow key={idx}>
                  <TableCell colSpan={6}>
                    <Skeleton className="h-11 w-full rounded-lg bg-muted" />
                  </TableCell>
                </TableRow>
              ))
            ) : transactions.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="h-60 text-center">
                  <div className="flex flex-col items-center justify-center gap-2 text-muted-foreground">
                    <ReceiptText className="size-10 text-muted-foreground/50" />
                    <p className="text-sm font-semibold text-foreground">
                      Không tìm thấy giao dịch nào
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Thử thay đổi bộ lọc hoặc bấm "Thêm giao dịch" để tạo mới.
                    </p>
                  </div>
                </TableCell>
              </TableRow>
            ) : (
              transactions.map((tx) => {
                const isIncome = tx.type === "INCOME";
                const isTransfer = tx.type === "TRANSFER";

                return (
                  <TableRow
                    key={tx.id}
                    className="border-b border-border transition-colors last:border-b-0 hover:bg-muted/40"
                  >
                    {/* Cột 1: Giao dịch (Icon + Ghi chú + Đính kèm hóa đơn) */}
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <div
                          className={cn(
                            "shrink-0 rounded-xl border p-2",
                            isTransfer
                              ? "border-primary/25 bg-primary/10 text-primary"
                              : isIncome
                              ? "border-success/25 bg-success/10 text-success"
                              : "border-destructive/25 bg-destructive/10 text-destructive"
                          )}
                        >
                          {isTransfer ? (
                            <ArrowLeftRight className="size-4" />
                          ) : (
                            renderCategoryIcon(tx.categoryIcon, "size-4")
                          )}
                        </div>
                        <div className="flex flex-col min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span
                              onClick={() => onViewDetail(tx)}
                              className="cursor-pointer truncate text-xs font-bold text-foreground transition-colors hover:text-primary"
                            >
                              {tx.note ||
                                (isTransfer
                                  ? "Chuyển tiền nội bộ"
                                  : tx.categoryName || "Giao dịch")}
                            </span>
                            {tx.imageUrl && (
                              <button
                                type="button"
                                onClick={() => onViewDetail(tx)}
                                title="Có đính kèm ảnh hóa đơn — Nhấn để xem"
                                className="inline-flex shrink-0 cursor-pointer items-center gap-0.5 rounded border border-primary/25 bg-primary/10 px-1.5 py-0.5 text-xs font-medium text-primary hover:bg-primary/20"
                              >
                                <Paperclip className="size-2.5" />
                                <span>Hóa đơn</span>
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    </TableCell>

                    {/* Cột 2: Danh mục */}
                    <TableCell>
                      {isTransfer ? (
                        <span className="inline-flex items-center rounded-md border border-primary/30 bg-primary/10 px-2 py-0.5 text-xs font-semibold text-primary">
                          Chuyển khoản
                        </span>
                      ) : (
                        <span
                          className={cn(
                            "inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-semibold",
                            isIncome
                              ? "border-success/30 bg-success/10 text-success"
                              : "border-border bg-muted text-foreground"
                          )}
                        >
                          {tx.categoryName || "Chưa phân loại"}
                        </span>
                      )}
                    </TableCell>

                    {/* Cột 3: Ví thanh toán */}
                    <TableCell>
                      {isTransfer && tx.destinationWalletName ? (
                        <div className="flex items-center gap-1 text-xs font-medium text-foreground">
                          <span className="truncate max-w-24">{tx.walletName}</span>
                          <ArrowRight className="size-3 shrink-0 text-primary" />
                          <span className="max-w-24 truncate font-semibold text-primary">
                            {tx.destinationWalletName}
                          </span>
                        </div>
                      ) : (
                        <span className="text-xs font-medium text-foreground">
                          {tx.walletName}
                        </span>
                      )}
                    </TableCell>

                    {/* Cột 4: Thời gian */}
                    <TableCell className="text-xs text-muted-foreground">
                      {formatDateTime(tx.transactionDate)}
                    </TableCell>

                    {/* Cột 5: Số tiền & Số dư sau giao dịch */}
                    <TableCell className="text-right">
                      <div
                        className={cn(
                          "text-xs font-extrabold",
                          isTransfer
                            ? "text-blue-600"
                            : isIncome
                            ? "text-emerald-600"
                            : "text-rose-600"
                        )}
                      >
                        {isIncome ? "+" : isTransfer ? "" : "-"}
                        {formatCurrency(tx.amount)}
                      </div>
                      {tx.balanceAfter !== undefined && tx.balanceAfter !== null && (
                        <div className="text-[10px] text-slate-400 mt-0.5">
                          Số dư: {formatCurrency(tx.balanceAfter)}
                        </div>
                      )}
                    </TableCell>

                    {/* Cột 6: Thao tác */}
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-1">
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => onViewDetail(tx)}
                          title="Xem chi tiết"
                          className="size-7 p-0 text-slate-500 hover:text-blue-600 hover:bg-blue-50"
                        >
                          <Eye className="size-3.5" />
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => onEdit(tx)}
                          title="Chỉnh sửa"
                          className="size-7 p-0 text-slate-500 hover:text-amber-600 hover:bg-amber-50"
                        >
                          <Pencil className="size-3.5" />
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => onDelete(tx)}
                          title="Xóa vào thùng rác"
                          className="size-7 p-0 text-slate-500 hover:text-rose-600 hover:bg-rose-50"
                        >
                          <Trash2 className="size-3.5" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </table>
      </div>

      {/* Footer Phân trang ghim cố định ở đáy (shrink-0) */}
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-x-3 gap-y-1 border-t border-border bg-card px-3 py-2 text-xs text-muted-foreground sm:px-4">
        <div className="hidden items-center gap-2 sm:flex">
          <span>Hiển thị</span>
          <select
            value={pageSize}
            aria-label="Số giao dịch mỗi trang"
            onChange={(e) => {
              const newSize = Number(e.target.value);
              setFilters({ size: newSize, page: 0 });
              fetchTransactions(0);
            }}
            className="h-7 cursor-pointer rounded-md border border-border bg-background px-2 text-xs font-semibold text-foreground outline-none focus:border-ring"
          >
            <option value={10}>10</option>
            <option value={20}>20</option>
            <option value={50}>50</option>
          </select>
          <span>
            trong tổng số <strong className="text-foreground">{totalElements}</strong> giao dịch
          </span>
        </div>

        <span className="sm:hidden">{totalElements} giao dịch</span>
        <div className="ml-auto flex items-center gap-1">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={currentPage <= 0 || loading}
            onClick={() => fetchTransactions(currentPage - 1)}
            aria-label="Trang trước"
            className="size-11 p-0 text-xs sm:h-8 sm:w-auto sm:px-2.5"
          >
            <ChevronLeft className="size-4" aria-hidden="true" />
            <span className="hidden sm:inline">Trước</span>
          </Button>
          <span className="px-1 text-xs font-semibold text-foreground">
            Trang {currentPage + 1} / {Math.max(totalPages, 1)}
          </span>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={currentPage + 1 >= totalPages || loading}
            onClick={() => fetchTransactions(currentPage + 1)}
            aria-label="Trang sau"
            className="size-11 p-0 text-xs sm:h-8 sm:w-auto sm:px-2.5"
          >
            <span className="hidden sm:inline">Sau</span>
            <ChevronRight className="size-4" aria-hidden="true" />
          </Button>
        </div>
      </div>
    </Card>
  );
};
