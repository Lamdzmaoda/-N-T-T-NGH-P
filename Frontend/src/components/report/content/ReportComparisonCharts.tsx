import { Bar, BarChart, CartesianGrid, ReferenceLine, XAxis, YAxis } from "recharts";
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";
import { useIsMobile } from "@/hooks/use-mobile";
import { useReducedMotion } from "@/hooks/useReducedMotion";

type Periods = { current: string; previous: string };
type ComparisonValue = { label: string; current: number; previous: number };

const number = new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 1 });
const amount = new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" });
const periodKeys = ["current", "previous"] as const;
const colors = { current: "var(--primary)", previous: "var(--muted-foreground)" };
const axisTick = { fill: "var(--muted-foreground)" };

function formatAxis(value: number) {
  const magnitude = Math.abs(value);
  if (magnitude >= 1_000_000_000) return number.format(value / 1_000_000_000) + " tỷ";
  if (magnitude >= 1_000_000) return number.format(value / 1_000_000) + " tr";
  if (magnitude >= 1_000) return number.format(value / 1_000) + "k";
  return number.format(value);
}

function PeriodLegend({ periods }: { periods: Periods }) {
  return (
    <ul aria-label="Kỳ báo cáo và kỳ đối chiếu" className="flex flex-wrap justify-center gap-x-4 gap-y-1 text-xs font-medium text-muted-foreground">
      {periodKeys.map((key) => (
        <li key={key} className="flex items-center gap-1.5">
          <span aria-hidden="true" className="size-2.5 rounded-sm" style={{ backgroundColor: colors[key] }} />
          {periods[key]}
        </li>
      ))}
    </ul>
  );
}

export function ReportTotalsChart({ values, periods }: { values: ComparisonValue[]; periods: Periods }) {
  const mobile = useIsMobile();
  const reducedMotion = useReducedMotion();
  const amounts = values.flatMap((entry) => [entry.current, entry.previous]);
  const min = Math.min(0, ...amounts);
  const max = Math.max(0, ...amounts);
  const config = {
    current: { label: periods.current, color: colors.current },
    previous: { label: periods.previous, color: colors.previous },
  };

  if (min === 0 && max === 0) {
    return <p className="mt-3 rounded-lg border border-dashed border-border p-4 text-center text-sm text-muted-foreground">
      Hai kỳ chưa có số liệu thu chi để vẽ biểu đồ.
    </p>;
  }

  return (
    <figure aria-label="Biểu đồ so sánh thu chi hai kỳ" className="mt-3 min-w-0 space-y-2">
      <PeriodLegend periods={periods} />
      <ChartContainer config={config} className="h-48 w-full min-w-0 sm:h-64">
        <BarChart data={values} margin={{ top: 10, right: 8, bottom: 0, left: 0 }} barGap={4} barSize={mobile ? 16 : 30}>
          <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="3 3" />
          <XAxis dataKey="label" tick={axisTick} tickLine={false} axisLine={false} tickMargin={6} fontSize={12} interval={0} />
          <YAxis domain={[min, max]} tickCount={5} width={mobile ? 50 : 66} tickFormatter={formatAxis}
            tick={axisTick} tickLine={false} axisLine={false} fontSize={11}
          />
          <ReferenceLine y={0} stroke="var(--muted-foreground)" />
          {!mobile && <ChartTooltip cursor={{ fill: "var(--muted)", fillOpacity: 0.35 }} content={
            <ChartTooltipContent formatter={(value, name) => (
              <div className="flex w-full items-baseline justify-between gap-3">
                <span className="text-muted-foreground">{name}</span>
                <strong className="font-semibold tabular-nums">{amount.format(Number(value))}</strong>
              </div>
            )} />
          } />}
          {periodKeys.map((key) => (
            <Bar key={key} dataKey={key} name={periods[key]} fill={`var(--color-${key})`}
              isAnimationActive={!mobile && !reducedMotion} animationDuration={300}
            />
          ))}
        </BarChart>
      </ChartContainer>
    </figure>
  );
}

export function ReportCategoryChart({ values, periods }: { values: (ComparisonValue & { id: string })[]; periods: Periods }) {
  const rows = [...values]
    .filter((entry) => entry.current > 0 || entry.previous > 0)
    .sort((a, b) => Math.max(b.current, b.previous) - Math.max(a.current, a.previous))
    .slice(0, 5);
  if (!rows.length) return null;
  const max = Math.max(...rows.flatMap((entry) => [entry.current, entry.previous]));

  return (
    <figure aria-labelledby="report-category-chart-title" className="mt-4 min-w-0 rounded-lg border border-border p-3 sm:p-4">
      <figcaption id="report-category-chart-title" className="mb-2 text-sm font-semibold">
        {rows.length === 5 ? "5 danh mục chi nhiều nhất" : "Các danh mục có chi tiêu"}
      </figcaption>
      <PeriodLegend periods={periods} />
      <ul className="mt-2 divide-y divide-border">
        {rows.map((row) => (
          <li key={row.id} className="grid min-w-0 gap-1.5 py-2 sm:grid-cols-3 sm:items-center sm:gap-3">
            <span className="min-w-0 text-sm font-medium wrap-anywhere">{row.label}</span>
            <dl className="min-w-0 space-y-1 sm:col-span-2">
              {periodKeys.map((key) => (
                <div key={key}>
                  <dt className="sr-only">{periods[key]}</dt>
                  <dd className="flex min-w-0 items-center gap-2">
                    <span aria-hidden="true" className="block h-2 min-w-0 flex-1 overflow-hidden rounded-sm bg-muted">
                      <span className="block h-full rounded-sm" style={{ width: `${row[key] / max * 100}%`, backgroundColor: colors[key] }} />
                    </span>
                    <span className="basis-28 text-right text-xs font-medium wrap-anywhere tabular-nums">{amount.format(row[key])}</span>
                  </dd>
                </div>
              ))}
            </dl>
          </li>
        ))}
      </ul>
    </figure>
  );
}
