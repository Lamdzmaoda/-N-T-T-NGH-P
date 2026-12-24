import { useEffect, type ReactNode } from "react";
import { Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useReportStore } from "@/stores/useReportStore";

const displayPeriod = (period: string) => period.split("-").reverse().join("/");

export function ReportInsightsPanel({ current, previous, ready, children }: {
  current: string;
  previous: string;
  ready: boolean;
  children: ReactNode;
}) {
  const { data: result, loading: pending, error } = useReportStore(state => state.insights);
  const analyze = useReportStore(state => state.analyze);
  const clearInsights = useReportStore(state => state.clearInsights);
  const samePeriod = current === previous;
  useEffect(() => clearInsights, [current, previous, clearInsights]);

  return (
    <section aria-labelledby="report-insights-heading" className="min-w-0 self-start rounded-xl border border-border bg-card p-3 shadow-xs sm:p-5">
      <h2 id="report-insights-heading" className="font-semibold">Điểm đáng chú ý</h2>
      <p className="mt-1 text-xs text-muted-foreground">Tháng {displayPeriod(current)} so với {displayPeriod(previous)}</p>
      <div className="mt-3" aria-live="polite" aria-busy={pending}>
        {result ? (
          <>
            <h3 className="text-sm font-semibold">Phân tích biến động</h3>
            {result.insights.length ? (
              <ol className="mt-2 space-y-2">
                {result.insights.map(({ title, detail }) => (
                  <li key={title + detail} className="rounded-lg border border-border bg-muted/50 p-3">
                    <h4 className="text-sm font-semibold wrap-anywhere">{title}</h4>
                    <p className="mt-1 text-sm wrap-anywhere text-muted-foreground">{detail}</p>
                  </li>
                ))}
              </ol>
            ) : <p className="mt-2 text-sm text-muted-foreground">Hai kỳ chưa có số liệu đáng chú ý.</p>}
          </>
        ) : children}
      </div>
      {error && <p role="alert" className="mt-3 text-sm text-destructive">{error}</p>}
      {samePeriod && <p className="mt-3 text-xs text-muted-foreground">Chọn hai kỳ khác nhau để phân tích.</p>}
      {!result && (
        <Button type="button" className="mt-3 min-h-10 rounded-lg" disabled={!ready || pending || samePeriod} onClick={() => void analyze(current, previous)}>
          <Sparkles data-icon="inline-start" aria-hidden="true" />
          {pending ? "Đang phân tích…" : error ? "Thử phân tích lại" : "Phân tích bằng AI"}
        </Button>
      )}
    </section>
  );
}
