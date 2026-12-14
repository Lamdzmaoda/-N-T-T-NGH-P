import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import { Skeleton } from "@/components/ui/skeleton";
import { useAdminDashboardStore } from "@/stores/useAdminDashboardStore";

const chartConfig = {
  income: { label: "Thu nhập", color: "var(--chart-2)" },
  expense: { label: "Chi tiêu", color: "var(--chart-4)" },
} satisfies ChartConfig;

const formatYAxis = (value: number) => {
  if (value === 0) return "0";
  if (value >= 1_000_000_000)
    return `${(value / 1_000_000_000).toFixed(1).replace(/\.0$/, "")} tỷ`;
  if (value >= 1_000_000)
    return `${(value / 1_000_000).toFixed(1).replace(/\.0$/, "")}tr`;
  if (value >= 1_000) return `${Math.round(value / 1_000)}k`;
  return `${value}`;
};

export function AdminTransactionChart() {
  const { transactions, loading } = useAdminDashboardStore();

  return (
    <Card className="border-border shadow-xs">
      <CardHeader className="pb-2">
        <CardTitle className="text-base font-semibold text-foreground">
          Dòng tiền toàn hệ thống
        </CardTitle>
        <CardDescription className="text-xs text-muted-foreground">
          Tổng thu và chi theo tháng, không gồm giao dịch chuyển khoản
        </CardDescription>
      </CardHeader>
      <CardContent className="pt-2">
        {loading && transactions.length === 0 ? (
          <Skeleton className="h-[260px] w-full rounded-lg" />
        ) : (
          <ChartContainer config={chartConfig} className="h-[260px] w-full">
            <BarChart
              data={transactions}
              margin={{ top: 10, right: 12, left: 0, bottom: 0 }}
              barGap={2}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                vertical={false}
                stroke="var(--border)"
              />
              <XAxis
                dataKey="period"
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
                width={60}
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
              <Bar
                dataKey="income"
                fill="var(--color-income)"
                maxBarSize={18}
              />
              <Bar
                dataKey="expense"
                fill="var(--color-expense)"
                maxBarSize={18}
              />
            </BarChart>
          </ChartContainer>
        )}
      </CardContent>
    </Card>
  );
}