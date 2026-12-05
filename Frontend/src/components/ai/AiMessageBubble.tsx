import { Bot, FileCheck2, User as UserIcon } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { AiMessageItem } from "@/types/ai";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import remarkBreaks from "remark-breaks";

interface AiMessageBubbleProps {
  message: AiMessageItem;
}

export default function AiMessageBubble({ message }: AiMessageBubbleProps) {
  const isUser = message.role === "user";

  return (
    <div
      className={cn(
        "flex items-start gap-3",
        isUser ? "justify-end" : "justify-start"
      )}
    >
      {!isUser && (
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
          <Bot className="h-4 w-4" />
        </div>
      )}

      <div
        className={cn(
          "flex max-w-xl flex-col gap-1.5",
          isUser ? "items-end" : "items-start"
        )}
      >
                <div
          className={cn(
            "rounded-2xl px-4 py-2.5 text-sm leading-relaxed",
            isUser
              ? "whitespace-pre-wrap bg-primary text-primary-foreground"
              : "border border-border bg-muted/50 text-foreground"
          )}
        >
          {isUser || message.isStreaming ? (
            <span className="whitespace-pre-wrap">
              {message.content ||
                (message.isStreaming ? "Đang phân tích dữ liệu..." : "")}
            </span>
          ) : (
            <div className="ai-markdown">
              <ReactMarkdown remarkPlugins={[remarkGfm, remarkBreaks]}>
                {message.content}
              </ReactMarkdown>
            </div>
          )}
          {message.isStreaming && message.content && (
            <span className="ml-1 inline-block h-3.5 w-1.5 animate-pulse bg-primary align-middle" />
          )}
        </div>

        {message.draft && (
          <Badge variant="secondary">
            <FileCheck2 className="mr-1 h-3 w-3" />
            Đã tạo bản nháp giao dịch ở bảng bên trái
          </Badge>
        )}
      </div>

      {isUser && (
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-secondary text-secondary-foreground">
          <UserIcon className="h-4 w-4" />
        </div>
      )}
    </div>
  );
}