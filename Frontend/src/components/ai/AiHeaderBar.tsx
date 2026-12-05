import { RotateCcw, Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { AiQuotaResponse } from "@/types/ai";

interface AiHeaderBarProps {
  quota: AiQuotaResponse | null;
  isStreaming: boolean;
  hasMessages: boolean;
  onClearHistory: () => void;
}

export default function AiHeaderBar({
  quota,
  isStreaming,
  hasMessages,
  onClearHistory,
}: AiHeaderBarProps) {
  return (
    <header className="shrink-0 border-b border-border bg-card px-4 py-3 md:px-6">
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
          {quota && (
            <Badge variant="secondary">
              Chat: {quota.dailyChatRemaining}/{quota.dailyChatLimit} lượt hôm nay
            </Badge>
          )}
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onClearHistory}
            disabled={isStreaming || !hasMessages}
          >
            <RotateCcw className="mr-1.5 h-3.5 w-3.5" />
            Làm mới hội thoại
          </Button>
        </div>
      </div>
    </header>
  );
}