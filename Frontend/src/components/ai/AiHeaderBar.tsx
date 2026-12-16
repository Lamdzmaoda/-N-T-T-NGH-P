import { History, Plus, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { AiQuotaResponse } from "@/types/ai";

interface AiHeaderBarProps {
  quota: AiQuotaResponse | null;
  isStreaming: boolean;
  sessionsCount: number;
  onOpenSessions: () => void;
  onNewSession: () => void;
}

export function AiQuotaUsage({ quota }: { quota: AiQuotaResponse | null }) {
  const usage = quota?.dailyTokenUsagePercent;
  if (usage == null) return <p className="text-sm text-muted-foreground">Chưa tải được hạn mức AI.</p>;
  return (
    <div className="space-y-1.5 rounded-lg border border-border bg-muted/40 px-3 py-2">
      <p className="flex items-center justify-between gap-3 text-sm font-medium">
        Mức sử dụng AI hôm nay <span className="tabular-nums">{usage}%</span>
      </p>
      <progress aria-label="Hạn mức AI đã dùng hôm nay" value={usage} max={100} className="block h-1.5 w-full accent-primary" />
      <p className="text-xs text-muted-foreground">
        {usage === 100 ? "Đã hết hạn mức. Làm mới lúc 07:00 giờ Việt Nam." : "Làm mới lúc 07:00 giờ Việt Nam."}
      </p>
    </div>
  );
}

export default function AiHeaderBar({
  quota,
  isStreaming,
  sessionsCount,
  onOpenSessions,
  onNewSession,
}: AiHeaderBarProps) {
  return (
    <header className="hidden shrink-0 border-b border-border bg-card px-6 py-3 lg:block">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <Sparkles className="h-4 w-4" />
          </div>
          <div className="flex flex-col">
            <h1 className="text-base font-bold text-foreground md:text-lg">
              Trợ lý MoniQ AI
            </h1>
            <p className="text-xs text-muted-foreground">
              Tự động bóc tách giao dịch, quét hóa đơn &amp; cố vấn tài chính cá nhân
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {quota?.dailyTokenUsagePercent != null && <AiQuotaUsage quota={quota} />}
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onOpenSessions}
          >
            <History className="mr-1.5 h-3.5 w-3.5" />
            Lịch sử ({sessionsCount})
          </Button>
          <Button
            type="button"
            variant="default"
            size="sm"
            onClick={onNewSession}
            disabled={isStreaming}
          >
            <Plus className="mr-1.5 h-3.5 w-3.5" />
            Cuộc trò chuyện mới
          </Button>
        </div>
      </div>
    </header>
  );
}
