import React, { useEffect } from "react";
import { Card, CardContent } from "@/components/ui/card";
import {
  Wallet,
  ArrowUpRight,
  ArrowDownRight,
  PiggyBank,
  TrendingUp,
  TrendingDown,
  MoreHorizontal,
} from "lucide-react";
import { useWalletStore } from "@/stores/useWalletStore";
import { useAnalyticsStore } from "@/stores/useAnalyticsStore";
import { AnimatedNumber } from "./AnimatedNumber";
import { FloatingCard } from "./FloatingCard";

export function StatCards() {
  const { totalBalance, fetchTotalBalance } = useWalletStore();
  const { summary, fetchDashboardSummary } = useAnalyticsStore();

  useEffect(() => {
    fetchTotalBalance();
    fetchDashboardSummary();
  }, [fetchTotalBalance, fetchDashboardSummary]);

  const formatCurrency = (val?: number) => {
    if (val === undefined || val === null) return "0";
    return new Intl.NumberFormat("vi-VN").format(val);
  };

  const formatRate = (rate?: number) => {
    if (rate === undefined || rate === null) return "--%";

    const sign = rate > 0 ? "+" : "";
    return `${sign}${rate.toFixed(1).replace(".", ",")}%`;
  };

  // 1. Kiểm tra tăng / giảm thực tế dựa theo tỉ lệ tăng trưởng %
  const isNetWorthUp = (summary?.netWorthGrowthRate ?? 0) >= 0;
  const isIncomeUp = (summary?.incomeGrowthRate ?? 0) >= 0;
  const isExpenseUp = (summary?.expenseGrowthRate ?? 0) >= 0;
  const isSavingsPositive = (summary?.totalSavings ?? 0) >= 0;

  const stats = [
    {
      title: "Tổng tài sản",
      raw: totalBalance?.totalBalance ?? 0,
      currency: `${totalBalance?.currency ?? "VND"}`,
      badge: `${totalBalance?.totalWallets ?? 0} ví`,
      change: formatRate(summary?.netWorthGrowthRate),
      trend: isNetWorthUp ? "up" : "down",
      trendColor: isNetWorthUp ? "text-chart-2" : "text-destructive",
      subtext: "so với tháng trước",
      icon: Wallet,
      iconBg: "bg-primary/10 text-primary",
    },
    {
      title: "Thu nhập tháng này",
      raw: summary?.totalIncome ?? 0,
      currency: "₫",
      change: formatRate(summary?.incomeGrowthRate),
      trend: isIncomeUp ? "up" : "down",
      trendColor: isIncomeUp ? "text-chart-2" : "text-destructive",
      subtext: "so với tháng trước",
      icon: isIncomeUp ? ArrowUpRight : ArrowDownRight,
      iconBg: isIncomeUp
        ? "bg-chart-2/10 text-chart-2"
        : "bg-destructive/10 text-destructive",
    },
    {
      title: "Chi tiêu tháng này",
      raw: summary?.totalExpense ?? 0,
      currency: "₫",
      change: formatRate(summary?.expenseGrowthRate),
      trend: isExpenseUp ? "up" : "down",
      trendColor: isExpenseUp ? "text-destructive" : "text-chart-2",
      subtext: "so với tháng trước",
      icon: isExpenseUp ? ArrowUpRight : ArrowDownRight,
      iconBg: isExpenseUp
        ? "bg-destructive/10 text-destructive"
        : "bg-chart-2/10 text-chart-2",
    },
    {
      title: "Tiết kiệm",
      raw: summary?.totalSavings ?? 0,
      currency: "₫",
      change: isSavingsPositive ? "Dương" : "âm",
      trend: isSavingsPositive ? "up" : "down",
      trendColor: isSavingsPositive ? "text-chart-2" : "text-destructive",
      subtext: "so với tháng trước",
      icon: PiggyBank,
      iconBg: "bg-chart-3/10 text-chart-3",
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 lg:gap-5">
      {stats.map((stat, idx) => {
        const Icon = stat.icon;
        const isUp = stat.trend === "up";

        return (
          <FloatingCard key={idx} className="h-full rounded-2xl">
            <Card
              key={idx}
              className="glass-panel h-full border border-border shadow-xs rounded-2xl p-5"
            >
              <CardContent className="p-0">
                {/* Header của Card: Icon + Dấu 3 chấm */}
                <div className="flex items-center justify-between">
                  <div
                    className={`dash-icon flex h-10 w-10 items-center justify-center rounded-xl ${stat.iconBg}`}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                  <button
                    type="button"
                    className="text-muted-foreground hover:text-foreground p-1 rounded-md transition-colors"
                  >
                    <MoreHorizontal className="h-4 w-4" />
                  </button>
                </div>

                {/* Tên chỉ số */}
                <div className="mt-3.5 ">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-medium text-muted-foreground">
                      {stat.title}
                    </span>
                    {stat.badge && (
                      <span className="inline-flex items-center px-1.5 py-0.5 rounded-md text-[10px] font-medium bg-muted text-muted-foreground border border-border">
                        {stat.badge}
                      </span>
                    )}
                  </div>

                  {/* Con số tiền lớn — đếm lên khi có dữ liệu */}
                  <div className="mt-1 flex items-baseline gap-1">
                    <AnimatedNumber
                      value={stat.raw}
                      format={formatCurrency}
                      duration={1100}
                      delay={idx * 120}
                      className="text-2xl font-semibold tabular-nums text-foreground"
                    />
                    <span className="text-sm font-medium text-muted-foreground">
                      {stat.currency}
                    </span>
                  </div>
                </div>

                {/* Phần trăm tăng / giảm */}
                <div className="mt-3 flex items-center gap-1.5 text-[11px] font-medium">
                  <span
                    className={`inline-flex items-center gap-0.5 font-semibold tabular-nums ${stat.trendColor}`}
                  >
                    {isUp ? (
                      <TrendingUp className="h-3.5 w-3.5" />
                    ) : (
                      <TrendingDown className="h-3.5 w-3.5" />
                    )}
                    {stat.change}
                  </span>
                  <span className="text-muted-foreground">{stat.subtext}</span>
                </div>
              </CardContent>
            </Card>
          </FloatingCard>
        );
      })}
    </div>
  );
}

export default StatCards;
