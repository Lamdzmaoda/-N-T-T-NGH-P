import { useEffect, useRef } from "react";
import AiEmptyState from "@/components/ai/AiEmptyState";
import AiMessageBubble from "@/components/ai/AiMessageBubble";
import { Skeleton } from "@/components/ui/skeleton";
import type { AiMessageItem } from "@/types/ai";

interface AiChatViewportProps {
  messages: AiMessageItem[];
  loadingHistory: boolean;
  isStreaming: boolean;
  onSelectPrompt: (prompt: string) => void;
}

export default function AiChatViewport({
  messages,
  loadingHistory,
  isStreaming,
  onSelectPrompt,
}: AiChatViewportProps) {
  const scrollEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    scrollEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  return (
    <div className="min-h-0 flex-1 overflow-y-auto p-4">
      <div className="flex flex-col gap-4">
        {loadingHistory ? (
          <div className="flex flex-col gap-3">
            <Skeleton className="h-14 w-2/3 rounded-xl" />
            <Skeleton className="ml-auto h-12 w-1/2 rounded-xl" />
            <Skeleton className="h-20 w-3/4 rounded-xl" />
          </div>
        ) : messages.length === 0 ? (
          <AiEmptyState
            disabled={isStreaming}
            onSelectPrompt={onSelectPrompt}
          />
        ) : (
          messages.map((msg, idx) => (
            <AiMessageBubble key={msg.id ?? idx} message={msg} />
          ))
        )}
        <div ref={scrollEndRef} />
      </div>
    </div>
  );
}