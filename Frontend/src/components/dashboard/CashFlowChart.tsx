import React, { useEffect, useState } from "react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid } from "recharts";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart";
import { useAnalyticsStore } from "@/stores/useAnalyticsStore";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { Loader2 } from "lucide-react";

const chartConfig = {
  income: {
    label: "Thu nhập",
    color: "var(--chart-2)",
  },
  expense: {
    label: "Chi tiêu",
    color: "var(--chart-4)",
  },
};

export function CashFlowChart() {
  const currentYear = new Date().getFullYear().toString();
  const [selectedYear, setSelectedYear] = useState<string>(currentYear);
  const reducedMotion = useReducedMotion();

  const { cashFlow, isCashFlowLoading, fetchCashFlow } = useAnalyticsStore();

  useEffect(() => {
    fetchCashFlow(Number(selectedYear));
  }, [selectedYear, fetchCashFlow]);

  const formatYAxis = (val: number) => {
    if (val == 0) return "0";
    if (val >= 1_000_000_000)
      return `${(val / 1_000_000_000).toFixed(1).replace(/\.0$/, "")} tỷ`;
    if (val >= 1_000_000)
      return `${(val / 1_000_000).toFixed(1).replace(/\.0$/, "")}tr`;
    if (val >= 1_000) return `${(val / 1_000).toFixed(0)}k`;
    return `${val}`;
  };

  return (
    <Card className="glass-panel col-span-1 lg:col-span-8 border border-border shadow-xs rounded-2xl p-2 sm:p-4">
      <CardHeader className="flex flex-row items-center justify-between pb-4">
        <div>
          <CardTitle className="text-base font-semibold text-foreground">
            Dòng tiền
          </CardTitle>
          <CardDescription className="text-xs text-muted-foreground mt-0.5">
            Thu nhập và chi tiêu 12 tháng năm {selectedYear}
          </CardDescription>
        </div>

        {/* Legend chú giải & Bộ lọc năm */}
        <div className="flex items-center gap-4">
          <div className="hidden sm:flex items-center gap-3 text-xs font-medium text-muted-foreground">
            <div className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-chart-2" />
              <span>Thu nhập</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-chart-4" />
              <span>Chi tiêu</span>
            </div>
          </div>

          <select
            value={selectedYear}
            onChange={(e) => setSelectedYear(e.target.value)}
            className="h-8 px-2.5 text-xs font-medium rounded-lg border border-border bg-muted text-foreground focus:outline-none focus:border-ring cursor-pointer"
          >
            <option value="2026">Năm 2026</option>
            <option value="2025">Năm 2025</option>
          </select>
        </div>
      </CardHeader>

      <CardContent className="px-2 pt-2">
        {isCashFlowLoading && cashFlow.length === 0 ? (
          <div className="h-55 w-full flex items-center justify-center text-muted-foreground gap-2">
            <Loader2 className="w-5 h-5 animate-spin text-primary" />
            <span className="text-xs">Đang tải dữ liệu dòng tiền...</span>
          </div>
        ) : (
          <ChartContainer config={chartConfig} className="h-[260px] w-full">
            <BarChart
              data={cashFlow}
              margin={{ top: 10, right: 10, left: 5, bottom: 0 }}
              barGap={2}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                vertical={false}
                stroke="var(--border)"
              />
              <XAxis
                dataKey="month"
                stroke="var(--muted-foreground)"
                fontSize={10}
                tickLine={false}
                axisLine={false}
              />
              <YAxis
                stroke="var(--muted-foreground)"
                fontSize={10}
                tickLine={false}
                axisLine={false}
                width={70}
                tickFormatter={formatYAxis}
              />
              <ChartTooltip
                cursor={{ fill: "var(--muted)" }}
                content={
                  <ChartTooltipContent
                    indicator="dashed"
                    formatter={(value) =>
                      `${Number(value).toLocaleString("vi-VN")} đ`
                    }
                  />
                }
              />
              {/* Hai series: thu nhập chạy trước, chi tiêu vào sau 90ms */}
              {/* Hai series: thu nhập chạy trước, chi tiêu vào sau 90ms */}
              <Bar
                dataKey="income"
                fill="var(--color-income)"
                maxBarSize={16}
                isAnimationActive={!reducedMotion}
                animationBegin={80}
                animationDuration={1100}
                animationEasing="ease-out"
              />
              <Bar
                dataKey="expense"
                fill="var(--color-expense)"
                maxBarSize={16}
                isAnimationActive={!reducedMotion}
                animationBegin={260}
                animationDuration={1100}
                animationEasing="ease-out"
              />
            </BarChart>
          </ChartContainer>
        )}
      </CardContent>
    </Card>
  );
}

export default CashFlowChart;
