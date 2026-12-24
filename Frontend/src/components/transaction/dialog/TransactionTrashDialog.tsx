import { useEffect, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useTransactionStore } from "@/stores/useTransactionStore";
import { cn } from "@/lib/utils";
import { ArrowLeftRight, Inbox, RotateCcw, Trash2 } from "lucide-react";

interface TransactionTrashDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export const TransactionTrashDialog = ({
  open,
  onOpenChange,
}: TransactionTrashDialogProps) => {
  const {
    trashTransactions,
    submitting,
    fetchTrashTransactions,
    restoreTransaction,
    permanentDeleteTransaction,
  } = useTransactionStore();

  useEffect(() => {
    if (open) {
      fetchTrashTransactions();
    }
  }, [open, fetchTrashTransactions]);

  const formatCurrency = (val: number) =>
    new Intl.NumberFormat("vi-VN", {
      style: "currency",
      currency: "VND",
    }).format(val);

  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const handlePermanentDelete = (id: string) => {
    setConfirmDeleteId(id);
  };

  const confirmPermanentDelete = async () => {
    if (!confirmDeleteId) return;
    await permanentDeleteTransaction(confirmDeleteId);
    setConfirmDeleteId(null);
  };

  return (
    <>
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[85vh] flex-col border-border bg-card sm:max-w-xl">
        <DialogHeader>
          <DialogTitle className="text-lg font-bold text-foreground">
            Thùng rác giao dịch
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            Khôi phục giao dịch đã xóa (tự động cập nhật lại số dư ví) hoặc xóa vĩnh viễn.
          </DialogDescription>
        </DialogHeader>

        <div className="flex-1 min-h-0 overflow-y-auto py-2 flex flex-col gap-2.5 pr-1">
          {trashTransactions.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center text-muted-foreground">
              <Inbox className="mb-2 size-10 text-muted-foreground/50" />
              <p className="text-sm font-semibold text-foreground">Thùng rác trống</p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Không có giao dịch nào đang nằm trong thùng rác.
              </p>
            </div>
          ) : (
            trashTransactions.map((tx) => {
              const isIncome = tx.type === "INCOME";
              const isTransfer = tx.type === "TRANSFER";

              return (
                <div
                  key={tx.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-border bg-muted/40 p-3"
                >
                  <div className="flex min-w-0 flex-col">
                    <div className="flex items-center gap-1.5">
                      {isTransfer && (
                        <ArrowLeftRight className="size-3.5 shrink-0 text-primary" />
                      )}
                      <span className="truncate text-xs font-bold text-foreground">
                        {tx.note || tx.categoryName || "Giao dịch đã xóa"}
                      </span>
                    </div>
                    <span className="mt-0.5 text-[11px] text-muted-foreground">
                      {tx.walletName} •{" "}
                      {new Date(tx.transactionDate).toLocaleDateString("vi-VN")}
                    </span>
                  </div>

                  <div className="flex shrink-0 items-center gap-3">
                    <span
                      className={cn(
                        "text-xs font-extrabold tabular-nums",
                        isTransfer
                          ? "text-primary"
                          : isIncome
                          ? "text-success"
                          : "text-destructive"
                      )}
                    >
                      {isIncome ? "+" : isTransfer ? "" : "-"}
                      {formatCurrency(tx.amount)}
                    </span>

                    <div className="flex items-center gap-1">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={submitting}
                        onClick={() => restoreTransaction(tx.id)}
                        title="Khôi phục"
                        className="h-7 border-primary/30 px-2 text-xs text-primary hover:bg-primary/10"
                      >
                        <RotateCcw className="mr-1 size-3" /> Khôi phục
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        disabled={submitting}
                        onClick={() => handlePermanentDelete(tx.id)}
                        title="Xóa vĩnh viễn"
                        className="h-7 w-7 p-0 text-destructive hover:bg-destructive/10 hover:text-destructive"
                      >
                        <Trash2 className="size-3.5" />
                      </Button>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        <DialogFooter className="border-t border-border pt-2">
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Đóng
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
    <Dialog
      open={!!confirmDeleteId}
      onOpenChange={(isOpen) => !isOpen && setConfirmDeleteId(null)}
    >
      <DialogContent className="border-border bg-card sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-foreground">Xác nhận xóa vĩnh viễn</DialogTitle>
          <DialogDescription className="text-muted-foreground">
            Xóa vĩnh viễn giao dịch này? Dữ liệu sẽ không thể khôi phục lại.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            disabled={submitting}
            onClick={() => setConfirmDeleteId(null)}
          >
            Hủy
          </Button>
          <Button
            type="button"
            variant="destructive"
            disabled={submitting}
            onClick={confirmPermanentDelete}
          >
            Xóa vĩnh viễn
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
    </>
  );
};