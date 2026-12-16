import { useLayoutEffect, useRef, useState } from "react";
import { ArrowDown } from "lucide-react";
import AiEmptyState from "@/components/ai/AiEmptyState";
import AiMessageBubble from "@/components/ai/AiMessageBubble";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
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
  const scrollRef = useRef<HTMLDivElement>(null);
  const following = useRef(true);
  const [showLatest, setShowLatest] = useState(false);

  useLayoutEffect(() => {
    const scroll = scrollRef.current;
    if (scroll && following.current) scroll.scrollTop = scroll.scrollHeight;
  }, [messages]);

  return (
    <div className="relative flex min-h-0 flex-1 flex-col">
      <div ref={scrollRef} role="region" aria-label="Tin nhắn trong hội thoại"
        className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 py-4 sm:px-5"
        onScroll={event => {
          const { scrollHeight, scrollTop, clientHeight } = event.currentTarget;
          following.current = scrollHeight - scrollTop - clientHeight <= 64;
          setShowLatest(!following.current);
        }}>
        <div className="mx-auto flex max-w-3xl flex-col gap-3 sm:gap-4">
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
        </div>
      </div>
      {showLatest && (
        <Button type="button" variant="outline" size="sm"
          className="absolute bottom-3 left-1/2 h-10 -translate-x-1/2 rounded-full bg-card shadow-sm"
          onClick={() => {
            following.current = true;
            if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
            setShowLatest(false);
          }}>
          <ArrowDown className="size-4" aria-hidden="true" />
          Tin nhắn mới nhất
        </Button>
      )}
    </div>
  );
}
