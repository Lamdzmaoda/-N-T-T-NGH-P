import React, { useEffect, useMemo, useState } from "react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
// Dòng 9: PieChart của thư viện vẽ biểu đồ recharts
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from "recharts";

// Dòng 10: Import thêm 'PieChart as PieIcon' từ lucide-react
import { Loader2, MoreHorizontal, PieChart as PieIcon } from "lucide-react";
import { useAnalyticsStore } from "@/stores/useAnalyticsStore";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { AnimatedNumber } from "./AnimatedNumber";

/**
 * Danh mục luôn có màu riêng (dùng lại ở trang Danh mục, Ngân sách) nên donut
 * giữ đúng màu đó — màu ở đây mang nghĩa định danh, không phải trang trí.
 * Chỉ khi danh mục chưa có màu mới rơi về một sắc duy nhất, đậm dần theo thứ hạng.
 */
const FALLBACK_COLOR = "var(--chart-1)";
const MAX_SLICES = 5;
export function ExpenseStructureChart() {
  const [filterType, setFilterType] = useState<"month" | "today">("month");
  const reducedMotion = useReducedMotion();

  const { categoryExpenses, isCategoryExpensesLoading, fetchCategoryExpenses } =
    useAnalyticsStore();

  const today = useMemo(() => new Date(), []);
  const currentDay = today.getDate();
  const currentMonth = today.getMonth() + 1;
  const currentYear = today.getFullYear();

  useEffect(() => {
    if (filterType === "today") {
      fetchCategoryExpenses(currentDay, currentMonth, currentYear);
    } else {
      fetchCategoryExpenses(undefined, currentMonth, currentYear);
    }
  }, [
    filterType,
    currentDay,
    currentMonth,
    currentYear,
    fetchCategoryExpenses,
  ]);

  const totalExpense = useMemo(() => {
    return categoryExpenses.reduce((sum, item) => sum + item.amount, 0);
  }, [categoryExpenses]);

  const formatCenterAmount = (val: number) => {
    if (val === 0) return "0 đ";
    if (val >= 1_000_000_000)
      return `${(val / 1_000_000_000).toFixed(1).replace(/\.0$/, "")} tỷ`;
    if (val >= 1_000_000)
      return `${(val / 1_000_000).toFixed(1).replace(/\.0$/, "")}tr`;
    if (val >= 1_000) return `${(val / 1_000).toFixed(0)}k`;
    return `${val} đ`;
  };

  const chartData = useMemo(() => {
    // Sắp xếp lớn → nhỏ để mắt đọc được ngay khoản nào chiếm nhiều nhất
    const sorted = [...categoryExpenses]
      .filter((item) => item.percentage >= 0.5)
      .sort((a, b) => b.percentage - a.percentage);
    const top = sorted.slice(0, MAX_SLICES);
    const rest = sorted.slice(MAX_SLICES);

    const rows = top.map((item, idx) => ({
      name: item.categoryName,
      value: item.percentage,
      color: item.categoryColor ?? FALLBACK_COLOR,
      // Không có màu riêng thì tách bằng độ đậm thay vì thêm hue lạ
      opacity: item.categoryColor ? 1 : Math.max(0.4, 1 - idx * 0.18),
    }));

    // Gộp phần đuôi thành "Khác" để donut không vỡ thành chục lát mỏng
    if (rest.length > 0) {
      rows.push({
        name: `Khác (${rest.length} danh mục)`,
        value: rest.reduce((sum, item) => sum + item.percentage, 0),
        color: "var(--muted-foreground)",
        opacity: 1,
      });
    }

    return rows;
  }, [categoryExpenses]);

  return (
    <Card className="glass-panel col-span-1 lg:col-span-4 border border-border shadow-xs rounded-2xl p-2 sm:p-4 flex flex-col justify-between">
      <CardHeader className="pb-0 space-y-2">
        <div>
          <CardTitle className="text-base font-semibold text-foreground">
            Cơ cấu chi tiêu
          </CardTitle>
          <CardDescription className="text-xs text-muted-foreground mt-0.5">
            {filterType === "today"
              ? `Hôm nay, ${currentDay}/${currentMonth}/${currentYear}`
              : `Tháng ${currentMonth}/${currentYear}`}
          </CardDescription>
        </div>
        <div className="flex items-center gap-0.5 rounded-lg bg-muted p-0.5 text-[11px] font-medium w-fit">
          <button
            type="button"
            onClick={() => setFilterType("today")}
            className={`cursor-pointer rounded-md px-2.5 py-1 transition-colors ${
              filterType === "today"
                ? "bg-card text-primary shadow-xs"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            Hôm nay
          </button>
          <button
            type="button"
            onClick={() => setFilterType("month")}
            className={`cursor-pointer rounded-md px-2.5 py-1 transition-colors ${
              filterType === "month"
                ? "bg-card text-primary shadow-xs"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            Tháng này
          </button>
        </div>
      </CardHeader>

      <CardContent className="pt-2 pb-0 flex flex-col items-center">
        {isCategoryExpensesLoading ? (
          <div className="h-75 w-full flex flex-col items-center justify-center text-muted-foreground gap-2">
            <Loader2 className="w-5 h-5 animate-spin text-primary" />
            <span className="text-xs">Đang tải cơ cấu...</span>
          </div>
        ) : chartData.length === 0 ? (
          <div className="h-75 w-full flex flex-col items-center justify-center text-muted-foreground gap-2">
            <PieIcon className="w-10 h-10 stroke-[1.5] text-muted-foreground/50" />
            <span className="text-xs font-medium">
              Chưa có chi tiêu trong thời gian này
            </span>
          </div>
        ) : (
          <>
            {/* Vòng tròn Donut Chart kèm Text ở giữa tâm */}
            <div className="relative w-full h-75 flex items-center justify-center">
              <ResponsiveContainer
                width="100%"
                height="100%"
                minWidth={0}
                minHeight={0}
                initialDimension={{ width: 320, height: 300 }}
              >
                <PieChart>
                  <Tooltip
                    formatter={(value: any, name: any) => [`${value}%`, name]}
                    contentStyle={{
                      borderRadius: "10px",
                      border: "1px solid var(--border)",
                      background: "var(--popover)",
                      color: "var(--popover-foreground)",
                      fontSize: "12px",
                    }}
                    itemStyle={{ color: "var(--popover-foreground)" }}
                    labelStyle={{ color: "var(--muted-foreground)" }}
                  />
                  <Pie
                    data={chartData}
                    cx="50%"
                    cy="50%"
                    innerRadius={55}
                    outerRadius={78}
                    paddingAngle={4}
                    dataKey="value"
                    strokeWidth={0}
                    isAnimationActive={!reducedMotion}
                    animationBegin={150}
                    animationDuration={1000}
                    animationEasing="ease-out"
                  >
                    {chartData.map((entry, index) => (
                      <Cell
                        key={`cell-${index}`}
                        fill={entry.color}
                        fillOpacity={entry.opacity}
                      />
                    ))}
                  </Pie>
                </PieChart>
              </ResponsiveContainer>

              {/* Chữ hiển thị ở chính giữa Donut Chart */}
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                <AnimatedNumber
                  value={totalExpense}
                  format={formatCenterAmount}
                  duration={1000}
                  delay={150}
                  className="text-xl font-semibold tabular-nums text-foreground leading-tight"
                />
                <span className="text-xs font-medium text-muted-foreground">
                  Tổng chi
                </span>
              </div>
            </div>

            {/* Chú giải danh mục tỉ lệ % ở dưới (Grid 2 cột) */}
            <div className="w-full grid grid-cols-2 gap-x-4 gap-y-2.5 pt-3 border-t border-border">
              {chartData.map((item, idx) => (
                <div
                  key={idx}
                  className="dash-row flex items-center justify-between text-xs"
                  style={{ "--dash-index": idx } as React.CSSProperties}
                >
                  <div className="flex items-center gap-1.5">
                    <span
                      className="h-2 w-2 rounded-full shrink-0"
                      style={{
                        backgroundColor: item.color,
                        opacity: item.opacity,
                      }}
                    />
                    <span className="font-medium text-muted-foreground truncate max-w-17.5">
                      {item.name}
                    </span>
                  </div>
                  <span className="font-semibold text-foreground tabular-nums">
                    {Math.round(item.value)}%
                  </span>
                </div>
              ))}
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}

export default ExpenseStructureChart;
