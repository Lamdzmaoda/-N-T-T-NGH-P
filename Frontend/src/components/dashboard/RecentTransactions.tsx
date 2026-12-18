import React, { useEffect } from "react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Link } from "react-router";
import {
  ArrowRight,
  ReceiptText,
  ArrowUpRight,
  ArrowLeftRight,
  ArrowDownLeft,
} from "lucide-react";
import { useTransactionStore } from "@/stores/useTransactionStore";

const RecentTransactions = () => {
  const { recentTransactions, fetchRecentTransactions, loading } =
    useTransactionStore();

  useEffect(() => {
    fetchRecentTransactions();
  }, [fetchRecentTransactions]);

  // 3. Hàm format ngày giờ đẹp (VD: 30/10/2026 15:30)
  const formatDateTime = (dateStr: string) => {
    if (!dateStr) return "";
    const date = new Date(dateStr);
    return new Intl.DateTimeFormat("vi-VN", {
      day: "2-digit",
      month: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    }).format(date);
  };

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat("vi-VN").format(val);
  };
  return (
    <Card className="glass-panel col-span-1 lg:col-span-8 border border-border shadow-xs rounded-2xl p-2 sm:p-4">
      {/* Header */}
      <CardHeader className="flex flex-row items-center justify-between pb-3">
        <div>
          <CardTitle className="text-base font-semibold text-foreground">
            Giao dịch gần đây
          </CardTitle>
          <CardDescription className="text-xs text-muted-foreground mt-0.5">
            Cập nhật theo thời gian thực
          </CardDescription>
        </div>
        {/* Link chuyển sang trang Giao dịch toàn bộ */}
        <Link
          to="/transactions"
          className="text-xs font-medium text-primary hover:text-primary/80 flex items-center gap-1 transition-colors"
        >
          <span>Xem tất cả</span>
          <ArrowRight className="h-3 w-3" />
        </Link>
      </CardHeader>
      {/* Danh sách giao dịch */}
      <CardContent className="pt-1 px-2 space-y-1">
        {recentTransactions.length === 0 ? (
          <div className="py-8 text-center text-muted-foreground">
            <ReceiptText className="mx-auto h-8 text-muted-foreground/50 mb-2" />
            <p className="text-xs">Chưa có giao dịch nào gần đây</p>
          </div>
        ) : (
          recentTransactions.map((tx, index) => {
            const isIncome = tx.type === "INCOME";
            const isTransfer = tx.type === "TRANSFER";
            const note = tx.note && tx.note !== "string" ? tx.note : "";
            const wallets = [tx.walletName, isTransfer && tx.destinationWalletName]
              .filter(Boolean)
              .join(" ➔ ");
            const description = (isTransfer ? [wallets, note] : [note, wallets])
              .filter(Boolean)
              .join(" • ");

            // Chọn icon và màu sắc tương ứng với từng loại giao dịch
            const iconBg = isIncome
              ? "bg-chart-2/10 text-chart-2"
              : isTransfer
                ? "bg-primary/10 text-primary"
                : "bg-destructive/10 text-destructive";

            const Icon = isIncome
              ? ArrowUpRight
              : isTransfer
                ? ArrowLeftRight
                : ArrowDownLeft;

            return (
              <div
                key={tx.id}
                className="dash-row flex items-center justify-between gap-3 p-2.5 rounded-xl hover:bg-muted/60 transition-colors"
                style={{ "--dash-index": index } as React.CSSProperties}
              >
                {/* Bên trái: Icon + Tên giao dịch & Ví */}
                <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-3">
                  <div
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${iconBg}`}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                  <div className="flex min-w-0 flex-col">
                    <span className="text-xs sm:text-sm font-medium text-foreground leading-tight">
                      {isTransfer
                        ? "Chuyển tiền"
                        : tx.categoryName || "Giao dịch"}
                    </span>
                    <span className="mt-0.5 truncate text-xs text-muted-foreground">
                      {description}
                    </span>
                  </div>
                </div>
                {/* Bên phải: Thời gian & Số tiền */}
                <div className="flex shrink-0 flex-col items-end text-right">
                  <span
                    className={`text-xs sm:text-sm font-semibold tabular-nums ${
                      isIncome
                        ? "text-chart-2"
                        : isTransfer
                          ? "text-primary"
                          : "text-destructive"
                    }`}
                  >
                    {isIncome ? "+" : isTransfer ? "" : "-"}
                    {formatCurrency(tx.amount)} ₫
                  </span>
                  <span className="text-xs text-muted-foreground mt-0.5">
                    {formatDateTime(tx.transactionDate)}
                  </span>
                </div>
              </div>
            );
          })
        )}
      </CardContent>
    </Card>
  );
};

export default RecentTransactions;
