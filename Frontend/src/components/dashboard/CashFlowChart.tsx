import { useEffect, useState } from "react";
import { Bar, BarChart, CartesianGrid, ReferenceLine, XAxis, YAxis } from "recharts";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { useIsMobile } from "@/hooks/use-mobile";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { useAnalyticsStore } from "@/stores/useAnalyticsStore";

const chartConfig = {
  income: { label: "Thu nhập", color: "var(--chart-2)" },
  expense: { label: "Chi tiêu", color: "var(--chart-4)" },
};

const series = ["income", "expense"] as const;
const mobileTicks = ["T1", "T3", "T6", "T9", "T12"];
const selectClass = "shrink-0 [&>select]:h-10 [&>select]:rounded-lg";
const money = new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" });
const axisNumber = new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 1 });

function formatAxis(value: number) {
  if (value >= 1_000_000_000) return axisNumber.format(value / 1_000_000_000) + " tỷ";
  if (value >= 1_000_000) return axisNumber.format(value / 1_000_000) + " tr";
  if (value >= 1_000) return axisNumber.format(value / 1_000) + "k";
  return axisNumber.format(value);
}

export function CashFlowChart() {
  const [currentYear] = useState(() => new Date().getFullYear());
  const [selectedYear, setSelectedYear] = useState(currentYear);
  const [selectedMonth, setSelectedMonth] = useState<number>();
  const mobile = useIsMobile();
  const reducedMotion = useReducedMotion();
  const { cashFlow, cashFlowYear, cashFlowError, isCashFlowLoading, fetchCashFlow } = useAnalyticsStore();

  useEffect(() => {
    void fetchCashFlow(selectedYear);
  }, [selectedYear, fetchCashFlow]);

  const loading = isCashFlowLoading || cashFlowYear !== selectedYear;
  const lastMonthWithActivity = cashFlow.findLast((month) => month.income !== 0 || month.expense !== 0);
  const month = cashFlow.find((entry) => entry.monthValue === selectedMonth) ?? lastMonthWithActivity;
  const canShowChart = !loading && !cashFlowError && month && lastMonthWithActivity;

  return (
    <Card className="glass-panel min-w-0 gap-2 rounded-2xl border border-border shadow-xs lg:col-span-8">
      <CardHeader className="flex flex-row items-center justify-between gap-2">
        <div className="min-w-0">
          <CardTitle className="text-base font-semibold">Dòng tiền</CardTitle>
          <CardDescription>Thu chi theo tháng</CardDescription>
        </div>
        <NativeSelect aria-label="Năm dòng tiền" className={selectClass} value={selectedYear}
          onChange={(event) => {
            setSelectedYear(Number(event.target.value));
            setSelectedMonth(undefined);
          }}
        >
          {[currentYear, currentYear - 1].map((year) => (
            <NativeSelectOption key={year} value={year}>Năm {year}</NativeSelectOption>
          ))}
        </NativeSelect>
      </CardHeader>

      <CardContent className="min-w-0 space-y-2">
        {loading ? (
          <p role="status" className="grid min-h-48 place-items-center text-sm text-muted-foreground">
            Đang tải dữ liệu dòng tiền…
          </p>
        ) : cashFlowError ? (
          <div className="flex min-h-48 flex-col items-center justify-center gap-2 text-center">
            <p role="alert" className="text-sm text-destructive">{cashFlowError}</p>
            <Button type="button" variant="outline" onClick={() => void fetchCashFlow(selectedYear)}>Thử lại</Button>
          </div>
        ) : canShowChart ? (
          <>
            <ul aria-label="Chú giải dòng tiền" className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
              {series.map((key) => (
                <li className="flex items-center gap-1.5" key={key}>
                  <span aria-hidden="true" className="size-2.5 rounded-full" style={{ backgroundColor: chartConfig[key].color }} />
                  {chartConfig[key].label}
                </li>
              ))}
            </ul>
            <ChartContainer config={chartConfig} className="h-48 w-full min-w-0 sm:h-64">
              <BarChart
                data={cashFlow}
                margin={{ top: 5, right: 4, left: 0, bottom: 0 }}
                barGap={2}
                onClick={({ activeLabel }) => {
                  const entry = cashFlow.find((point) => point.month === activeLabel);
                  if (entry) setSelectedMonth(entry.monthValue);
                }}
              >
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" />
                <XAxis dataKey="month" fontSize={10} tickLine={false} axisLine={false} tickMargin={6}
                  interval={0} ticks={mobile ? mobileTicks : undefined}
                />
                <YAxis fontSize={10} tickLine={false} axisLine={false}
                  width={mobile ? 42 : 54} tickCount={mobile ? 4 : 5} tickFormatter={formatAxis}
                />
                <ReferenceLine x={month.month} stroke="var(--muted-foreground)" strokeDasharray="3 3" />
                <ChartTooltip
                  trigger={mobile ? "click" : "hover"}
                  cursor={false}
                  content={mobile ? () => null : <ChartTooltipContent indicator="dot" />}
                />
                {series.map((key) => (
                  <Bar key={key} dataKey={key} fill={`var(--color-${key})`} maxBarSize={16}
                    isAnimationActive={!mobile && !reducedMotion} animationDuration={350}
                  />
                ))}
              </BarChart>
            </ChartContainer>
            <section aria-label="Chi tiết tháng" className="rounded-xl border border-border bg-card p-2.5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-xs font-semibold text-muted-foreground">Chi tiết tháng</h3>
                <NativeSelect aria-label="Tháng dòng tiền" className={selectClass} value={month.monthValue}
                  onChange={(event) => setSelectedMonth(Number(event.target.value))}
                >
                  {cashFlow.map((entry) => (
                    <NativeSelectOption key={entry.monthValue} value={entry.monthValue}>
                      Tháng {entry.monthValue}
                    </NativeSelectOption>
                  ))}
                </NativeSelect>
              </div>
              <dl aria-live="polite" className="mt-2 grid grid-cols-2 gap-2">
                {series.map((key) => (
                  <div key={key} className="min-w-0">
                    <dt className="text-xs text-muted-foreground">{chartConfig[key].label}</dt>
                    <dd className="text-sm font-semibold wrap-anywhere tabular-nums">{money.format(month[key])}</dd>
                  </div>
                ))}
              </dl>
            </section>
          </>
        ) : (
          <p className="grid min-h-48 place-items-center px-2 text-center text-sm text-muted-foreground">
            Chưa có thu nhập hoặc chi tiêu trong năm {selectedYear}.
          </p>
        )}
      </CardContent>
    </Card>
  );
}

export default CashFlowChart;
