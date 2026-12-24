import { motion } from "motion/react";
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
        "flex min-w-0 items-start gap-2 sm:gap-3",
        isUser ? "justify-end" : "justify-start"
      )}
    >
      {!isUser && (
        <div className="hidden h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary lg:flex">
          <Bot className="h-4 w-4" />
        </div>
      )}

      <div
        className={cn(
          "flex min-w-0 max-w-full flex-col gap-1.5 sm:max-w-xl",
          isUser ? "items-end" : "items-start"
        )}
      >
        <div
          className={cn(
            "max-w-full break-words rounded-2xl px-3 py-2.5 text-sm leading-relaxed sm:px-4",
            isUser
              ? "whitespace-pre-wrap bg-primary text-primary-foreground"
              : "border border-border bg-muted/50 text-foreground"
          )}
        >
          {message.imageUrl && (
            <img
              src={message.imageUrl}
              alt="Ảnh hóa đơn đã gửi"
              className="mb-2 max-h-60 w-full rounded-xl border border-border/50 bg-background/40 object-contain"
            />
          )}
          {isUser || message.isStreaming ? (
            message.isStreaming && !message.content ? (
              <span
                className="inline-flex items-center gap-2 text-muted-foreground"
                role="status"
                aria-label="Đang phân tích dữ liệu"
              >
                <span className="inline-flex items-center gap-1" aria-hidden="true">
                  {[0, 1, 2].map((dot) => (
                    <motion.span
                      key={dot}
                      className="size-1.5 rounded-full bg-primary"
                      animate={{ y: [0, -4, 0], opacity: [0.4, 1, 0.4] }}
                      transition={{
                        duration: 0.9,
                        repeat: Infinity,
                        delay: dot * 0.15,
                        ease: "easeInOut",
                      }}
                    />
                  ))}
                </span>
                <span className="ai-thinking-shimmer text-xs font-medium">
                  Đang phân tích dữ liệu...
                </span>
              </span>
            ) : (
              <span className="whitespace-pre-wrap">{message.content}</span>
            )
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

        {message.interrupted && (
          <p className="text-xs text-destructive">Câu trả lời bị gián đoạn giữa chừng.</p>
        )}
        {message.truncated && (
          <p className="text-xs text-muted-foreground">Mô hình đã dừng vì chạm giới hạn token đầu ra.</p>
        )}
        {message.draft && (
          <Badge variant="secondary">
            <FileCheck2 className="mr-1 h-3 w-3" />
            Đã tạo bản nháp giao dịch
          </Badge>
        )}
      </div>

      {isUser && (
        <div className="hidden h-8 w-8 shrink-0 items-center justify-center rounded-full bg-secondary text-secondary-foreground lg:flex">
          <UserIcon className="h-4 w-4" />
        </div>
      )}
    </div>
  );
}
