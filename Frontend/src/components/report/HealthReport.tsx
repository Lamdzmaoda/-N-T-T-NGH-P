import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router";
import { HelpCircle, RefreshCw, Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  analyticsService,
  type HealthReport as Report,
} from "@/services/analyticsService";
import { HealthFormulaDialog } from "./dialog/HealthFormulaDialog";

function scoreToneClass(ratio: number | null) {
  if (ratio === null) return "text-muted-foreground";
  return ratio < 0.5 ? "text-destructive" : "text-primary";
}

function barToneClass(ratio: number | null) {
  if (ratio === null) return "bg-muted-foreground/30";
  return ratio < 0.5 ? "bg-destructive" : "bg-primary";
}

export default function HealthReport() {
  const [confirmed, setConfirmed] = useState(false);
  const [revision, setRevision] = useState(0);
  const [openFormula, setOpenFormula] = useState(false);
  const [latestReport, setLatestReport] = useState<Report | undefined>(
    undefined,
  );
  const navigate = useNavigate();
  return (
    <section className="mx-auto flex max-w-5xl flex-col gap-5">
      <header data-tour="health-header" className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-foreground">
            Sức khỏe tài chính
          </h1>
          <p className="text-sm text-muted-foreground">
            Đánh giá tự động từ giao dịch cá nhân, ví, khoản vay và ngân sách
            trong tháng.
          </p>
        </div>
        <div data-tour="health-actions" className="flex items-center gap-2">
          <Button
            size="sm"
            variant="outline"
            onClick={() => setOpenFormula(true)}
          >
            <HelpCircle className="mr-1.5 h-4 w-4" />
            Cách tính điểm
          </Button>
          <Button
            size="sm"
            onClick={() =>
              navigate("/ai-assistant", {
                state: {
                  autoPrompt: [
                    "Hãy phân tích điểm sức khỏe tài chính hiện tại của tôi. Giải thích điểm tổng và những tiêu chí còn thiếu dữ liệu. Dựa vào các tiêu chí đã chấm, hãy chỉ ra việc nên ưu tiên và nêu số liệu liên quan.",
                    confirmed && latestReport?.noOpenLoans ? "Tôi xác nhận hiện không có nợ." : "",
                  ].filter(Boolean).join(" "),
                },
              })
            }
          >
            <Sparkles className="mr-1.5 h-4 w-4" />
            Nhờ AI phân tích
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={() => setRevision((v) => v + 1)}
          >
            <RefreshCw className="mr-1.5 h-3.5 w-3.5" />
            Cập nhật
          </Button>
        </div>
      </header>

      <Result
        key={revision + String(confirmed)}
        confirmed={confirmed}
        toggle={() => setConfirmed((v) => !v)}
        onLoaded={setLatestReport}
        onOpenFormula={() => setOpenFormula(true)}
      />

      <HealthFormulaDialog
        open={openFormula}
        onOpenChange={setOpenFormula}
        report={latestReport}
      />
    </section>
  );
}

function Result({
  confirmed,
  toggle,
  onLoaded,
  onOpenFormula,
}: {
  confirmed: boolean;
  toggle: () => void;
  onLoaded: (report: Report) => void;
  onOpenFormula: () => void;
}) {
  const [report, setReport] = useState<Report>();
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    analyticsService
      .health(confirmed, controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) {
          setReport(data);
          onLoaded(data);
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) setFailed(true);
      });
    return () => controller.abort();
  }, [confirmed, onLoaded]);

  if (failed) {
    return (
      <p role="alert" className="text-sm text-destructive">
        Không tải được điểm. Bấm Cập nhật để thử lại.
      </p>
    );
  }
  if (!report) {
    return (
      <p role="status" className="text-sm text-muted-foreground">
        Đang tính điểm…
      </p>
    );
  }

  const { asOf, score, level, available, criteria } = report;
  const scoredCount = criteria.filter((c) => c.available > 0).length;
  const weakCriteria = criteria
    .filter((c) => c.available > 0 && c.earned / c.available < 0.5)
    .map((c) => c.name);

  return (
    <>
      <div className="grid items-center gap-5 rounded-xl border border-border bg-card p-5 sm:grid-cols-3">
        <div className="flex flex-col gap-1">
          <p className="text-xs text-muted-foreground">
            Tạm tính đến {asOf.split("-").reverse().join("/")}
          </p>
          <p
            className={cn(
              "my-1 text-4xl font-bold tabular-nums",
              scoreToneClass(score == null ? null : score / 100),
            )}
          >
            {score ?? "—"}
            <span className="text-xl text-muted-foreground"> / 100</span>
          </p>
          <div data-tour="health-actions" className="flex items-center gap-2">
            <Badge
              variant={
                score != null && score < 50 ? "destructive" : "secondary"
              }
            >
              {level}
            </Badge>
          </div>
        </div>

        <div className="flex flex-col gap-2.5 text-sm sm:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-medium text-foreground">
              Độ bao phủ dữ liệu: {available}% ({scoredCount}/5 tiêu chí)
            </span>
            <Button
              type="button"
              variant="link"
              size="sm"
              className="h-auto p-0 text-xs"
              onClick={onOpenFormula}
            >
              Xem công thức &amp; thang điểm →
            </Button>
          </div>

          <div className="h-2.5 w-full overflow-hidden rounded-full bg-muted">
            <div
              className={cn(
                "h-full rounded-full transition-all",
                barToneClass(score == null ? null : score / 100),
              )}
              style={{ width: `${Math.min(100, Math.max(0, score ?? 0))}%` }}
            />
          </div>

          <p className="text-xs text-muted-foreground">
            {weakCriteria.length > 0
              ? `Ưu tiên cải thiện: ${weakCriteria.join(", ")}.`
              : score != null
                ? "Các tiêu chí chính của bạn đang ở mức ổn định."
                : "Hãy tiếp tục ghi nhận thu chi để MoniQ đủ dữ liệu chấm điểm."}
          </p>
        </div>
      </div>

      <div className="divide-y divide-border rounded-xl border border-border bg-card">
        {criteria.map((item) => {
          const ratio =
            item.available > 0 ? item.earned / item.available : null;
          return (
            <article key={item.name} className="flex flex-col gap-2 p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-semibold text-foreground">{item.name}</h2>
                <span
                  className={cn(
                    "text-sm font-semibold tabular-nums",
                    scoreToneClass(ratio),
                  )}
                >
                  {item.available
                    ? `${item.earned}/${item.available} điểm`
                    : "Chưa tính"}
                  {item.available < item.weight && (
                    <span className="font-normal text-muted-foreground">
                      {" "}
                      · thiếu {item.weight - item.available}đ dữ liệu
                    </span>
                  )}
                </span>
              </div>

              {ratio !== null && (
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                  <div
                    className={cn(
                      "h-full rounded-full transition-all",
                      barToneClass(ratio),
                    )}
                    style={{
                      width: `${Math.min(100, Math.max(0, Math.round(ratio * 100)))}%`,
                    }}
                  />
                </div>
              )}

              <p className="text-sm text-muted-foreground">{item.detail}</p>

              <div className="flex flex-wrap items-center gap-3">
                {item.name === "Quản lý nợ" && item.available < item.weight && (
                  <Link
                    className="text-sm font-medium text-primary hover:underline"
                    to="/debts"
                  >
                    Cập nhật khoản vay →
                  </Link>
                )}
                {report.noOpenLoans && item.name === "Quản lý nợ" && (
                  <Button size="sm" variant="outline" onClick={toggle}>
                    {confirmed
                      ? "Bỏ xác nhận"
                      : "Xác nhận tôi không có nợ kỳ này"}
                  </Button>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </>
  );
}
