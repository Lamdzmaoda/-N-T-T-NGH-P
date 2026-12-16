import { CartesianGrid, Line, LineChart, XAxis, YAxis } from "recharts";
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
  total: { label: "Tài khoản mới", color: "var(--chart-1)" },
} satisfies ChartConfig;

export function AdminRegistrationChart() {
  const { registrations, loading } = useAdminDashboardStore();
  const total = registrations.reduce((sum, point) => sum + point.total, 0);

  return (
    <Card className="border-border shadow-xs">
      <CardHeader className="pb-2">
        <CardTitle className="text-base font-semibold text-foreground">
          Tài khoản đăng ký
        </CardTitle>
        <CardDescription className="text-xs text-muted-foreground">
          {new Intl.NumberFormat("vi-VN").format(total)} tài khoản mới trong{" "}
          {registrations.length || 6} tháng gần nhất
        </CardDescription>
      </CardHeader>
      <CardContent className="pt-2">
        {loading && registrations.length === 0 ? (
          <Skeleton className="h-[260px] w-full rounded-lg" />
        ) : (
          <ChartContainer config={chartConfig} className="h-[260px] w-full">
            <LineChart
              data={registrations}
              margin={{ top: 10, right: 12, left: 0, bottom: 0 }}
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
                allowDecimals={false}
                stroke="var(--muted-foreground)"
                fontSize={10}
                tickLine={false}
                axisLine={false}
                width={36}
              />
              <ChartTooltip content={<ChartTooltipContent indicator="line" />} />
              <Line
                type="monotone"
                dataKey="total"
                stroke="var(--color-total)"
                strokeWidth={2}
                dot={{ r: 3 }}
                activeDot={{ r: 5 }}
              />
            </LineChart>
          </ChartContainer>
        )}
      </CardContent>
    </Card>
  );
}