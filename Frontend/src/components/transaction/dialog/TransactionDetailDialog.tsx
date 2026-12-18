import { FamilySharing } from "./FamilySharing";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { renderCategoryIcon } from "@/components/admin/content/CategoryTable";
import type { Transaction } from "@/types/transaction";
import { cn } from "@/lib/utils";
import {
  ArrowLeftRight,
  ArrowRight,
  Calendar,
  ExternalLink,
  Image as ImageIcon,
  Pencil,
  Wallet,
} from "lucide-react";

interface TransactionDetailDialogProps {
  transaction: Transaction | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onEdit: (tx: Transaction) => void;
}

export const TransactionDetailDialog = ({
  transaction,
  open,
  onOpenChange,
  onEdit,
}: TransactionDetailDialogProps) => {
  if (!transaction) return null;

  const isIncome = transaction.type === "INCOME";
  const isTransfer = transaction.type === "TRANSFER";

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
      " lúc " +
      d.toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" })
    );
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg bg-card border-border max-h-5/6 flex flex-col">
        <DialogHeader>
          <DialogTitle className="text-lg font-bold text-foreground">
            Chi tiết giao dịch
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            Thông tin đối soát số dư và chứng từ hóa đơn đính kèm.
          </DialogDescription>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto flex flex-col gap-4 py-2 pr-1">
          {/* Header số tiền nổi bật */}
          <div className="flex items-center justify-between p-4 rounded-2xl border border-border bg-muted">
            <div className="flex items-center gap-3">
              <div
                className={cn(
                  "p-3 rounded-xl border",
                  isTransfer
                    ? "bg-primary/10 text-primary border-primary/30"
                    : isIncome
                    ? "bg-primary/10 text-primary border-primary/30"
                    : "bg-destructive/10 text-destructive border-destructive/30"
                )}
              >
                {isTransfer ? (
                  <ArrowLeftRight className="size-5" />
                ) : (
                  renderCategoryIcon(transaction.categoryIcon, "size-5")
                )}
              </div>
              <div>
                <div className="text-xs font-semibold text-muted-foreground">
                  {isTransfer
                    ? "Chuyển tiền nội bộ"
                    : transaction.categoryName || "Giao dịch"}
                </div>
                <div
                  className={cn(
                    "text-xl font-black mt-0.5",
                    isTransfer
                      ? "text-primary"
                      : isIncome
                      ? "text-primary"
                      : "text-destructive"
                  )}
                >
                  {isIncome ? "+" : isTransfer ? "" : "-"}
                  {formatCurrency(transaction.amount)}
                </div>
              </div>
            </div>

            <span
              className={cn(
                "px-2.5 py-1 rounded-full text-xs font-bold border",
                isTransfer
                  ? "bg-primary/10 text-primary border-primary/30"
                  : isIncome
                  ? "bg-primary/10 text-primary border-primary/30"
                  : "bg-destructive/10 text-destructive border-destructive/30"
              )}
            >
              {isTransfer ? "Chuyển khoản" : isIncome ? "Thu nhập" : "Chi tiêu"}
            </span>
          </div>

          {/* Thông tin chi tiết */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="p-3 rounded-xl border border-border bg-card flex flex-col gap-1">
              <span className="text-muted-foreground flex items-center gap-1">
                <Wallet className="size-3.5" /> Ví thực hiện
              </span>
              {isTransfer && transaction.destinationWalletName ? (
                <div className="font-semibold text-foreground flex items-center gap-1 flex-wrap">
                  <span>{transaction.walletName}</span>
                  <ArrowRight className="size-3 text-primary" />
                  <span className="text-primary">
                    {transaction.destinationWalletName}
                  </span>
                </div>
              ) : (
                <span className="font-semibold text-foreground">
                  {transaction.walletName}
                </span>
              )}
            </div>

            <div className="p-3 rounded-xl border border-border bg-card flex flex-col gap-1">
              <span className="text-muted-foreground flex items-center gap-1">
                <Calendar className="size-3.5" /> Thời gian giao dịch
              </span>
              <span className="font-semibold text-foreground">
                {formatDateTime(transaction.transactionDate)}
              </span>
            </div>

            <div className="p-3 rounded-xl border border-border bg-card flex flex-col gap-1">
              <span className="text-muted-foreground">Số dư ví sau giao dịch</span>
              <span className="font-bold text-foreground">
                {formatCurrency(transaction.balanceAfter)}
              </span>
            </div>

            <div className="p-3 rounded-xl border border-border bg-card flex flex-col gap-1">
              <span className="text-muted-foreground">Ghi chú</span>
              <span className="font-medium text-foreground">
                {transaction.note || "Không có ghi chú"}
              </span>
            </div>
          </div>

          {/* Ảnh hóa đơn Cloudinary (nếu có) */}
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                <ImageIcon className="size-4 text-primary" /> Ảnh hóa đơn / Chứng từ
              </span>
              {transaction.imageUrl && (
                <a
                  href={transaction.imageUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="text-xs font-semibold text-primary hover:underline flex items-center gap-1"
                >
                  Mở ảnh gốc <ExternalLink className="size-3" />
                </a>
              )}
            </div>

            {transaction.imageUrl ? (
              <div className="rounded-xl border border-border overflow-hidden bg-muted flex items-center justify-center max-h-64">
                <img
                  src={transaction.imageUrl}
                  alt="Hóa đơn giao dịch"
                  className="max-h-64 w-auto object-contain"
                />
              </div>
            ) : (
              <div className="p-4 rounded-xl border border-dashed border-border text-center text-xs text-muted-foreground">
                Giao dịch này không có ảnh hóa đơn đính kèm.
              </div>
            )}
          </div>
          {open && transaction.type === "EXPENSE" && (
            <FamilySharing key={transaction.id} transactionId={transaction.id} />
          )}
        </div>

        <DialogFooter className="pt-2 border-t border-border flex items-center justify-end gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            className="border-border text-foreground"
          >
            Đóng
          </Button>
          <Button
            type="button"
            onClick={() => {
              onOpenChange(false);
              onEdit(transaction);
            }}
            className="gap-1.5 bg-primary hover:bg-primary/90 text-primary-foreground"
          >
            <Pencil className="size-3.5" /> Chỉnh sửa
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
