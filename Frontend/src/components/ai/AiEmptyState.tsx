import { Bot } from "lucide-react";
import { Button } from "@/components/ui/button";

const QUICK_PROMPTS = [
  "Phân tích điểm sức khỏe tài chính của tôi và cách cải thiện",
  "Phát hiện các khoản chi tiêu bất thường tháng này",
  "Phân tích thói quen chi tiêu 30 ngày qua của tôi",
  "Nếu tháng này tôi mua laptop 20 triệu thì dòng tiền thế nào?",
  "Tạo báo cáo tài chính tổng kết tháng này cho tôi",
  "Ghi chi ăn phở 45k hôm nay",
];

interface AiEmptyStateProps {
  disabled: boolean;
  onSelectPrompt: (prompt: string) => void;
}

export default function AiEmptyState({
  disabled,
  onSelectPrompt,
}: AiEmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center gap-4 rounded-xl border border-dashed border-border bg-muted/30 px-6 py-10 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-primary">
        <Bot className="h-6 w-6" />
      </div>
      <div className="flex flex-col gap-1">
        <h2 className="text-base font-semibold text-foreground">
          Xin chào! Tôi là Cố vấn MoniQ AI
        </h2>
        <p className="max-w-md text-xs text-muted-foreground md:text-sm">
          Hãy hỏi về dòng tiền, hạn mức ngân sách, khoản vay hoặc gõ câu lệnh để tạo nhanh bản nháp giao dịch.
        </p>
      </div>
      <div className="grid w-full max-w-xl grid-cols-1 gap-2 sm:grid-cols-2">
        {QUICK_PROMPTS.map((prompt) => (
          <Button
            key={prompt}
            type="button"
            variant="outline"
            size="sm"
            className="h-auto justify-start whitespace-normal py-2 text-left"
            onClick={() => onSelectPrompt(prompt)}
            disabled={disabled}
          >
            {prompt}
          </Button>
        ))}
      </div>
    </div>
  );
}