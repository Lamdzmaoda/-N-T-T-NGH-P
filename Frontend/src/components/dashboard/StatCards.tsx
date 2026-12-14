import React, { useEffect } from "react";
import { Card, CardContent } from "@/components/ui/card";
import {
  Wallet,
  ArrowUpRight,
  ArrowDownRight,
  PiggyBank,
  TrendingUp,
  TrendingDown,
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
      title: "Số dư các ví",
      raw: totalBalance?.totalBalance,
      currency: !totalBalance?.currency || totalBalance.currency === "VND" ? "₫" : totalBalance.currency,
      badge: totalBalance ? `${totalBalance.totalWallets} ví` : undefined,
      change: formatRate(summary?.netWorthGrowthRate),
      trend: isNetWorthUp ? "up" : "down",
      trendColor: isNetWorthUp ? "text-chart-2" : "text-destructive",
      subtext: "so với tháng trước",
      icon: Wallet,
      iconBg: "bg-primary/10 text-primary",
    },
    {
      title: "Thu nhập tháng này",
      raw: summary?.totalIncome,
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
      raw: summary?.totalExpense,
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
      title: "Còn lại tháng này",
      raw: summary?.totalSavings,
      currency: "₫",
      change: undefined,
      trend: isSavingsPositive ? "up" : "down",
      trendColor: isSavingsPositive ? "text-chart-2" : "text-destructive",
      subtext: "Thu nhập trừ chi tiêu",
      icon: PiggyBank,
      iconBg: "bg-chart-3/10 text-chart-3",
    },
  ];

  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-5">
      {stats.map((stat, idx) => {
        const Icon = stat.icon;
        const isUp = stat.trend === "up";

        return (
          <FloatingCard key={stat.title} className="h-full min-w-0 rounded-2xl">
            <Card
              key={idx}
              className="glass-panel h-full min-w-0 rounded-2xl border border-border p-3 shadow-xs md:p-5"
            >
              <CardContent className="p-0">
                {/* Header của Card: Icon + Dấu 3 chấm */}
                <div className="flex items-center justify-between">
                  <div
                    className={`dash-icon flex size-8 items-center justify-center rounded-lg md:size-10 ${stat.iconBg}`}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                </div>

                {/* Tên chỉ số */}
                <div className="mt-2 md:mt-3.5">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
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
                  <div className="mt-1 flex min-w-0 flex-wrap items-baseline gap-x-1">
                    {stat.raw == null ? <span className="text-base text-muted-foreground" aria-label="Chưa có số liệu">—</span> : <>
                      <AnimatedNumber
                        value={stat.raw}
                        format={formatCurrency}
                        duration={650}
                        delay={idx * 60}
                        className="min-w-0 break-all text-lg font-semibold tabular-nums text-foreground md:text-2xl"
                      />
                      <span className="text-sm font-medium text-muted-foreground">{stat.currency}</span>
                    </>}
                  </div>
                </div>

                {/* Phần trăm tăng / giảm */}
                <div className="mt-2 flex flex-wrap items-center gap-x-1.5 text-xs font-medium md:mt-3">
                  {stat.raw != null && stat.change !== "--%" && stat.change && <span
                    className={`inline-flex items-center gap-0.5 font-semibold tabular-nums ${stat.trendColor}`}
                  >
                    {isUp ? (
                      <TrendingUp className="h-3.5 w-3.5" />
                    ) : (
                      <TrendingDown className="h-3.5 w-3.5" />
                    )}
                    {stat.change}
                  </span>}
                  {stat.raw != null && (stat.change === undefined || stat.change !== "--%") && (
                    <span className="text-muted-foreground">{stat.subtext}</span>
                  )}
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
