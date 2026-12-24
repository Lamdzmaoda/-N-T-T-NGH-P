import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import {
  ArrowLeftRight,
  Inbox,
  LayoutGrid,
  Loader2,
  Repeat,
  RotateCcw,
  Target,
  Trash2,
  Wallet as WalletIcon,
} from "lucide-react";
import { AppSidebar } from "@/components/app-sidebar";
import DashboardHeader from "@/components/layout/DashboardHeader";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useAuthStore } from "@/stores/useAuthStore";
import { useTrashStore, type TrashTab } from "@/stores/useTrashStore";
import { getErrorMessage } from "@/lib/errorHandler";
import { cn } from "@/lib/utils";

const formatCurrency = (val: number) =>
  new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" }).format(val);

const TrashEmpty = ({ label }: { label: string }) => (
  <div className="flex flex-col items-center justify-center py-14 text-center text-muted-foreground">
    <Inbox className="mb-2 size-10 text-muted-foreground/50" />
    <p className="text-sm font-semibold text-foreground">Thùng rác trống</p>
    <p className="mt-0.5 text-xs text-muted-foreground">
      Không có {label} nào đang nằm trong thùng rác.
    </p>
  </div>
);

export default function TrashPage() {
  const [tab, setTab] = useState<TrashTab>("transactions");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmTarget, setConfirmTarget] = useState<{
    type: Exclude<TrashTab, "categories">;
    id: string;
    label: string;
  } | null>(null);

  const ownerId = useAuthStore((s) => s.user?.id);
  const {
    ownerId: cachedOwnerId,
    loaded,
    loading,
    transactions,
    wallets,
    budgets,
    categories,
    recurrings,
    fetchAll,
    restoreItem,
    deleteItem,
  } = useTrashStore();

  const hasCache = Boolean(ownerId && cachedOwnerId === ownerId && loaded);

  const loadAll = useCallback(
    async (silent = false) => {
      if (!ownerId) return;
      try {
        await fetchAll(ownerId, { silent });
      } catch (err) {
        if (!silent) {
          toast.error(getErrorMessage(err, "Không thể tải dữ liệu thùng rác"));
        }
      }
    },
    [ownerId, fetchAll]
  );

  useEffect(() => {
    if (!ownerId) return;
    const state = useTrashStore.getState();
    const cached = state.ownerId === ownerId && state.loaded;
    // Nếu đã có cache của cùng tài khoản thì hiển thị ngay, làm mới âm thầm ở nền
    fetchAll(ownerId, { silent: cached }).catch((err) => {
      if (!cached) {
        toast.error(getErrorMessage(err, "Không thể tải dữ liệu thùng rác"));
      }
    });
  }, [ownerId, fetchAll]);

  const handleRestore = async (type: TrashTab, id: string) => {
    setBusyId(id);
    try {
      await restoreItem(type, id);
      toast.success("Khôi phục thành công");
    } catch (err) {
      toast.error(getErrorMessage(err, "Khôi phục thất bại"));
    } finally {
      setBusyId(null);
    }
  };

  const handlePermanentDelete = async () => {
    if (!confirmTarget) return;
    const { type, id } = confirmTarget;
    setBusyId(id);
    try {
      await deleteItem(type, id);
      toast.success("Đã xóa vĩnh viễn");
      setConfirmTarget(null);
    } catch (err) {
      toast.error(getErrorMessage(err, "Xóa vĩnh viễn thất bại"));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <SidebarProvider>
      <AppSidebar />
      <SidebarInset className="flex h-screen min-w-0 flex-col overflow-hidden bg-background">
        <DashboardHeader />

        <div className="dash-enter mx-auto flex min-h-0 w-full max-w-6xl flex-1 flex-col gap-4 overflow-hidden p-4 md:p-6">
          <div className="flex shrink-0 flex-wrap items-center justify-between gap-2">
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-foreground">Thùng rác</h1>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Khôi phục hoặc xóa vĩnh viễn dữ liệu đã xóa mềm. Danh mục đang gắn giao dịch chỉ hỗ trợ khôi phục.
              </p>
            </div>
            <Button data-tour="trash-refresh" type="button" variant="outline" size="sm" onClick={() => loadAll(false)} disabled={loading}>
              {loading ? (
                <Loader2 className="mr-1.5 size-3.5 animate-spin" />
              ) : (
                <RotateCcw className="mr-1.5 size-3.5" />
              )}
              Làm mới
            </Button>
          </div>

          <Tabs
            value={tab}
            onValueChange={(v) => setTab(v as TrashTab)}
            className="flex min-h-0 flex-1 flex-col gap-3"
          >
            <TabsList data-tour="trash-tabs" className="shrink-0 flex-wrap justify-start">
              <TabsTrigger value="transactions" className="gap-1.5">
                <ArrowLeftRight className="size-3.5" /> Giao dịch ({transactions.length})
              </TabsTrigger>
              <TabsTrigger value="wallets" className="gap-1.5">
                <WalletIcon className="size-3.5" /> Ví ({wallets.length})
              </TabsTrigger>
              <TabsTrigger value="budgets" className="gap-1.5">
                <Target className="size-3.5" /> Ngân sách ({budgets.length})
              </TabsTrigger>
              <TabsTrigger value="categories" className="gap-1.5">
                <LayoutGrid className="size-3.5" /> Danh mục ({categories.length})
              </TabsTrigger>
              <TabsTrigger value="recurrings" className="gap-1.5">
                <Repeat className="size-3.5" /> Định kỳ ({recurrings.length})
              </TabsTrigger>
            </TabsList>

            <Card className="flex min-h-0 flex-1 flex-col overflow-hidden border-border bg-card p-3">
              <div className="min-h-0 flex-1 overflow-y-auto pr-1">
                {loading && !hasCache ? (
                  <div className="flex items-center justify-center py-16 text-muted-foreground">
                    <Loader2 className="mr-2 size-4 animate-spin" /> Đang tải thùng rác...
                  </div>
                ) : (
                  <>
                    <TabsContent value="transactions" className="mt-0 flex flex-col gap-2">
                      {transactions.length === 0 ? (
                        <TrashEmpty label="giao dịch" />
                      ) : (
                        transactions.map((tx) => {
                          const isIncome = tx.type === "INCOME";
                          const isTransfer = tx.type === "TRANSFER";
                          return (
                            <div
                              key={tx.id}
                              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-muted/40 p-3"
                            >
                              <div className="min-w-0 flex-1">
                                <p className="truncate text-sm font-semibold text-foreground">
                                  {tx.note || tx.categoryName || "Giao dịch đã xóa"}
                                </p>
                                <p className="text-xs text-muted-foreground">
                                  {tx.walletName} •{" "}
                                  {new Date(tx.transactionDate).toLocaleDateString("vi-VN")}
                                </p>
                              </div>
                              <div className="flex shrink-0 items-center gap-2">
                                <span
                                  className={cn(
                                    "text-sm font-bold tabular-nums",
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
                                <Button
                                  size="sm"
                                  variant="outline"
                                  disabled={busyId === tx.id}
                                  onClick={() => handleRestore("transactions", tx.id)}
                                >
                                  <RotateCcw className="mr-1 size-3.5" /> Khôi phục
                                </Button>
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  disabled={busyId === tx.id}
                                  className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                                  onClick={() =>
                                    setConfirmTarget({
                                      type: "transactions",
                                      id: tx.id,
                                      label: tx.note || tx.categoryName || "giao dịch này",
                                    })
                                  }
                                >
                                  <Trash2 className="size-3.5" />
                                </Button>
                              </div>
                            </div>
                          );
                        })
                      )}
                    </TabsContent>

                    <TabsContent value="wallets" className="mt-0 flex flex-col gap-2">
                      {wallets.length === 0 ? (
                        <TrashEmpty label="ví" />
                      ) : (
                        wallets.map((w) => (
                          <div
                            key={w.id}
                            className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-muted/40 p-3"
                          >
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-sm font-semibold text-foreground">
                                {w.name}
                              </p>
                              <p className="text-xs text-muted-foreground">
                                Loại: {w.type} • Số dư: {formatCurrency(w.balance)}
                              </p>
                            </div>
                            <div className="flex shrink-0 items-center gap-2">
                              <Button
                                size="sm"
                                variant="outline"
                                disabled={busyId === w.id}
                                onClick={() => handleRestore("wallets", w.id)}
                              >
                                <RotateCcw className="mr-1 size-3.5" /> Khôi phục
                              </Button>
                              <Button
                                size="sm"
                                variant="ghost"
                                disabled={busyId === w.id}
                                className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                                onClick={() =>
                                  setConfirmTarget({
                                    type: "wallets",
                                    id: w.id,
                                    label: `ví "${w.name}"`,
                                  })
                                }
                              >
                                <Trash2 className="size-3.5" />
                              </Button>
                            </div>
                          </div>
                        ))
                      )}
                    </TabsContent>

                    <TabsContent value="budgets" className="mt-0 flex flex-col gap-2">
                      {budgets.length === 0 ? (
                        <TrashEmpty label="ngân sách" />
                      ) : (
                        budgets.map((b) => (
                          <div
                            key={b.id}
                            className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-muted/40 p-3"
                          >
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-sm font-semibold text-foreground">
                                {b.categoryName}
                              </p>
                              <p className="text-xs text-muted-foreground">
                                Hạn mức: {formatCurrency(b.limit)}
                              </p>
                            </div>
                            <div className="flex shrink-0 items-center gap-2">
                              <Button
                                size="sm"
                                variant="outline"
                                disabled={busyId === b.id}
                                onClick={() => handleRestore("budgets", b.id)}
                              >
                                <RotateCcw className="mr-1 size-3.5" /> Khôi phục
                              </Button>
                              <Button
                                size="sm"
                                variant="ghost"
                                disabled={busyId === b.id}
                                className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                                onClick={() =>
                                  setConfirmTarget({
                                    type: "budgets",
                                    id: b.id,
                                    label: `ngân sách "${b.categoryName}"`,
                                  })
                                }
                              >
                                <Trash2 className="size-3.5" />
                              </Button>
                            </div>
                          </div>
                        ))
                      )}
                    </TabsContent>

                    <TabsContent value="categories" className="mt-0 flex flex-col gap-2">
                      {categories.length === 0 ? (
                        <TrashEmpty label="danh mục cá nhân" />
                      ) : (
                        categories.map((c) => (
                          <div
                            key={c.id}
                            className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-muted/40 p-3"
                          >
                            <div className="flex min-w-0 flex-1 items-center gap-2">
                              <p className="truncate text-sm font-semibold text-foreground">
                                {c.name}
                              </p>
                              <Badge variant="secondary">
                                {c.type === "INCOME" ? "Thu nhập" : "Chi tiêu"}
                              </Badge>
                            </div>
                            <Button
                              size="sm"
                              variant="outline"
                              disabled={busyId === c.id}
                              onClick={() => handleRestore("categories", c.id)}
                            >
                              <RotateCcw className="mr-1 size-3.5" /> Khôi phục
                            </Button>
                          </div>
                        ))
                      )}
                    </TabsContent>

                    <TabsContent value="recurrings" className="mt-0 flex flex-col gap-2">
                      {recurrings.length === 0 ? (
                        <TrashEmpty label="lịch định kỳ" />
                      ) : (
                        recurrings.map((r) => (
                          <div
                            key={r.id}
                            className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-muted/40 p-3"
                          >
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-sm font-semibold text-foreground">
                                {r.note || r.categoryName || "Lịch định kỳ"}
                              </p>
                              <p className="text-xs text-muted-foreground">
                                {formatCurrency(r.amount)} • Khi khôi phục sẽ ở trạng thái tạm dừng
                              </p>
                            </div>
                            <div className="flex shrink-0 items-center gap-2">
                              <Button
                                size="sm"
                                variant="outline"
                                disabled={busyId === r.id}
                                onClick={() => handleRestore("recurrings", r.id)}
                              >
                                <RotateCcw className="mr-1 size-3.5" /> Khôi phục
                              </Button>
                              <Button
                                size="sm"
                                variant="ghost"
                                disabled={busyId === r.id}
                                className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                                onClick={() =>
                                  setConfirmTarget({
                                    type: "recurrings",
                                    id: r.id,
                                    label: r.note || "lịch định kỳ này",
                                  })
                                }
                              >
                                <Trash2 className="size-3.5" />
                              </Button>
                            </div>
                          </div>
                        ))
                      )}
                    </TabsContent>
                  </>
                )}
              </div>
            </Card>
          </Tabs>
        </div>

        <Dialog open={!!confirmTarget} onOpenChange={(open) => !open && setConfirmTarget(null)}>
          <DialogContent className="border-border bg-card sm:max-w-md">
            <DialogHeader>
              <DialogTitle className="text-foreground">Xác nhận xóa vĩnh viễn</DialogTitle>
              <DialogDescription className="text-muted-foreground">
                Bạn có chắc muốn xóa vĩnh viễn {confirmTarget?.label}? Dữ liệu sẽ không thể khôi
                phục lại.
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button variant="outline" onClick={() => setConfirmTarget(null)} disabled={!!busyId}>
                Hủy
              </Button>
              <Button variant="destructive" onClick={handlePermanentDelete} disabled={!!busyId}>
                {busyId ? <Loader2 className="mr-1.5 size-3.5 animate-spin" /> : null}
                Xóa vĩnh viễn
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </SidebarInset>
    </SidebarProvider>
  );
}
