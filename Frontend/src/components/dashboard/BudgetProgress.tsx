import React, { useEffect } from "react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Link } from "react-router";
import { ArrowRight, Loader2, Target } from "lucide-react";
import { useBudgetStore } from "@/stores/useBudgetStore";

// Chốt kỳ hiện tại một lần lúc mở app — không đọc Date trong lúc render
const currentPeriod = new Date();

const BudgetProgress = () => {
  const { budgets, loading, fetchBudgetProgress } = useBudgetStore();

  const currentMonth = currentPeriod.getMonth() + 1;
  const currentYear = currentPeriod.getFullYear();

  useEffect(() => {
    fetchBudgetProgress(currentMonth, currentYear);
  }, [currentMonth, currentYear, fetchBudgetProgress]);

  const formatMoney = (val: number) =>
    new Intl.NumberFormat("vi-VN").format(val);

  const displayBudgets = budgets.slice(0, 4);

  // Màu thanh tiến độ suy ra từ ngưỡng, không phụ thuộc class Tailwind thô từ API
  const barTone = (percent: number) =>
    percent >= 100
      ? "bg-destructive"
      : percent >= 80
        ? "bg-chart-3"
        : "bg-chart-2";

  return (
    <Card className=	"glass-panel col-span-1 lg:col-span-4 border border-border shadow-xs rounded-2xl p-2 sm:p-4 flex flex-col justify-start">
      {/* Header */}
      <CardHeader className="flex flex-row items-center justify-between pb-3">
        <div>
          <CardTitle className="text-base font-semibold text-foreground">
            Ngân sách tháng
          </CardTitle>
          <CardDescription className="text-xs text-muted-foreground mt-0.5">
            {budgets.length > 0
              ? `${budgets.length} Ngân sách theo dõi`
              : `Tháng ${currentMonth}/${currentYear}`}
          </CardDescription>
        </div>
        <Link
          to="/budgets"
          className="text-xs font-medium text-primary hover:text-primary/80 flex items-center gap-1 transition-colors"
        >
          <span>Chi tiết</span>
          <ArrowRight className="h-3 w-3" />
        </Link>
      </CardHeader>
      {/* Danh sách thanh tiến độ Progress bar */}
      <CardContent className="pt-3 px-2 space-y-4">
        {loading && budgets.length === 0 ? (
          <div className="h-40 w-full flex flex-col items-center justify-center text-muted-foreground gap-2">
            <Loader2 className="w-5 h-5 animate-spin text-primary" />
            <span className="text-xs">Đang tải tiến độ ngân sách...</span>
          </div>
        ) : displayBudgets.length === 0 ? (
          <div className="h-40 w-full flex flex-col items-center justify-center text-muted-foreground gap-2">
            <Target className="w-8 h-8 stroke-[1.5] text-muted-foreground/50" />
            <span className="text-xs font-medium">
              Chưa thiết lập ngân sách tháng này
            </span>
            <Link
              to="/budgets"
              className="text-xs font-medium text-primary hover:underline mt-1"
            >
              + Thiết lập ngay
            </Link>
          </div>
        ) : (
          <>
            {displayBudgets.map((b, index) => (
              <div
                key={b.id}
                className="dash-row space-y-1.5"
                style={{ "--dash-index": index } as React.CSSProperties}
              >
                {/* Tên danh mục & Con số */}
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-foreground">
                    {b.categoryName}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <span className="text-muted-foreground text-[11px] tabular-nums">
                      {formatMoney(b.spent)} / {formatMoney(b.limit)} ₫
                    </span>
                    <span
                      className={`font-semibold text-xs tabular-nums ${
                        b.percent >= 100
                          ? "text-destructive"
                          : "text-foreground"
                      }`}
                    >
                      {Math.round(b.percent)}%
                    </span>
                  </div>
                </div>
                {/* Thanh Progress bar: quét vào bằng clip-path khai báo trong CSS */}
                <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                  <div
                    className={`budget-bar h-full rounded-full ${barTone(b.percent)}`}
                    style={{ width: `${Math.min(b.percent, 100)}%` }}
                  />
                </div>
              </div>
            ))}
          </>
        )}
      </CardContent>
    </Card>
  );
};

export default BudgetProgress;
