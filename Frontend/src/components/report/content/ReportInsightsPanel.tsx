import { useRef, useState, type ReactNode } from "react";
import { Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getErrorMessage } from "@/lib/errorHandler";
import { analyticsService } from "@/services/analyticsService";
import { useAiStore } from "@/stores/useAiStore";
import type { ReportInsightsResponse } from "@/types/analytics";

const displayPeriod = (period: string) => period.split("-").reverse().join("/");

export function ReportInsightsPanel({ current, previous, ready, children }: {
  current: string;
  previous: string;
  ready: boolean;
  children: ReactNode;
}) {
  const [result, setResult] = useState<ReportInsightsResponse>();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string>();
  const requesting = useRef(false);
  const samePeriod = current === previous;

  async function analyze() {
    if (requesting.current) return;
    requesting.current = true;
    setPending(true);
    setError(undefined);
    try {
      setResult(await analyticsService.analyzeReportInsights(current, previous));
    } catch (failure) {
      setError(getErrorMessage(failure, "Chưa thể phân tích biến động. Vui lòng thử lại."));
    } finally {
      requesting.current = false;
      setPending(false);
      void useAiStore.getState().fetchQuota();
    }
  }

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
        <Button type="button" className="mt-3 min-h-10 rounded-lg" disabled={!ready || pending || samePeriod} onClick={() => void analyze()}>
          <Sparkles data-icon="inline-start" aria-hidden="true" />
          {pending ? "Đang phân tích…" : error ? "Thử phân tích lại" : "Phân tích bằng AI"}
        </Button>
      )}
    </section>
  );
}
