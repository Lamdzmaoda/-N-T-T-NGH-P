import { useEffect, useMemo, useState } from "react";
import { Bot, ReceiptText } from "lucide-react";
import { AppSidebar } from "@/components/app-sidebar";
import AiChatInputBar from "@/components/ai/AiChatInputBar";
import AiChatViewport from "@/components/ai/AiChatViewport";
import AiHeaderBar from "@/components/ai/AiHeaderBar";
import AiReceiptScannerCard from "@/components/ai/AiReceiptScannerCard";
import TransactionDraftCard from "@/components/ai/TransactionDraftCard";
import DashboardHeader from "@/components/layout/DashboardHeader";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { useAiStore } from "@/stores/useAiStore";
import AiSessionSheet from "@/components/ai/AiSessionSheet";

export default function AiAssistantPage() {
  const {
    messages,
    quota,
    loadingHistory,
    isStreaming,
    isScanning,
    sessions,
    activeSessionId,
    createSession,
    selectSession,
    renameSession,
    initAi,
    sendMessageStream,
    scanReceipt,
    deleteSession,
    dismissDraft,
    abortStream,
  } = useAiStore();

  useEffect(() => {
    initAi();
    return () => abortStream();
  }, [initAi, abortStream]);
  const [sessionSheetOpen, setSessionSheetOpen] = useState(false);
  const activeDraftEntry = useMemo(() => {
    for (let i = messages.length - 1; i >= 0; i -= 1) {
      if (messages[i].draft) {
        return { draft: messages[i].draft!, index: i };
      }
    }
    return null;
  }, [messages]);

  return (
    <SidebarProvider>
      <AppSidebar />
      <SidebarInset className="flex h-screen min-w-0 flex-col overflow-hidden bg-background">
        <DashboardHeader />

        <AiHeaderBar
          quota={quota}
          isStreaming={isStreaming}
          sessionsCount={sessions.length}
          onOpenSessions={() => setSessionSheetOpen(true)}
          onNewSession={createSession}
        />
        <AiSessionSheet
          open={sessionSheetOpen}
          onOpenChange={setSessionSheetOpen}
          sessions={sessions}
          activeSessionId={activeSessionId}
          isStreaming={isStreaming}
          onSelectSession={selectSession}
          onCreateSession={createSession}
          onRenameSession={renameSession}
          onDeleteSession={deleteSession}
        />

        <div className="min-h-0 flex-1 overflow-y-auto p-4 md:p-6 lg:overflow-hidden">
          <div className="mx-auto grid h-full max-w-7xl grid-cols-1 gap-5 lg:grid-cols-12">
            {/* Cột trái: Quét hóa đơn & Ghim bản nháp giao dịch */}
            <section className="flex min-h-0 flex-col gap-4 lg:col-span-5 lg:overflow-y-auto lg:pr-1">
              <AiReceiptScannerCard
                quota={quota}
                isScanning={isScanning}
                disabled={isStreaming}
                onScanReceipt={scanReceipt}
              />

              {activeDraftEntry ? (
                <TransactionDraftCard
                  key={activeDraftEntry.index}
                  draft={activeDraftEntry.draft}
                  onDismiss={() => dismissDraft(activeDraftEntry.index)}
                />
              ) : (
                <Card className="rounded-xl border border-dashed border-border bg-muted/20">
                  <CardContent className="flex flex-col items-center gap-2 py-8 text-center">
                    <ReceiptText className="h-8 w-8 text-muted-foreground" />
                    <p className="text-sm font-medium text-foreground">
                      Chưa có bản nháp giao dịch
                    </p>
                    <p className="max-w-xs text-xs text-muted-foreground">
                      Quét ảnh hóa đơn ở trên hoặc nhắn cho MoniQ AI (ví dụ: &ldquo;Ăn trưa 55k&rdquo;) để tạo bản nháp kiểm tra trước khi lưu.
                    </p>
                  </CardContent>
                </Card>
              )}
            </section>

            {/* Cột phải: Khung chat Cố vấn tài chính */}
            <section className="flex min-h-0 flex-col overflow-hidden rounded-xl border border-border bg-card shadow-xs lg:col-span-7">
              <div className="flex shrink-0 items-center justify-between border-b border-border bg-muted/30 px-4 py-3">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
                    <Bot className="h-4 w-4" />
                  </div>
                  <div className="flex flex-col">
                    <span className="text-sm font-semibold text-card-foreground">
                      Cố vấn tài chính
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {isStreaming ? "Đang trả lời..." : "Sẵn sàng hỗ trợ"}
                    </span>
                  </div>
                </div>
                <Badge variant="outline">SSE Realtime</Badge>
              </div>

              <AiChatViewport
                messages={messages}
                loadingHistory={loadingHistory}
                isStreaming={isStreaming}
                onSelectPrompt={sendMessageStream}
              />

              <AiChatInputBar
                isStreaming={isStreaming}
                onSendMessage={sendMessageStream}
              />
            </section>
          </div>
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}