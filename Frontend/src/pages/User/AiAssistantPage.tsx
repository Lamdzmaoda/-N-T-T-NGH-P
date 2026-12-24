import { useEffect, useState } from "react";
import { Bot, History, Plus, ReceiptText } from "lucide-react";
import { AppSidebar } from "@/components/app-sidebar";
import AiChatInputBar from "@/components/ai/AiChatInputBar";
import AiChatViewport from "@/components/ai/AiChatViewport";
import AiHeaderBar, { AiQuotaUsage } from "@/components/ai/AiHeaderBar";
import AiReceiptScannerCard from "@/components/ai/AiReceiptScannerCard";
import TransactionDraftCard from "@/components/ai/TransactionDraftCard";
import DashboardHeader from "@/components/layout/DashboardHeader";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { useAiStore } from "@/stores/useAiStore";
import { useIsMobile } from "@/hooks/use-mobile";
import AiSessionSheet from "@/components/ai/AiSessionSheet";
import { useLocation, useNavigate } from "react-router";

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
    fetchQuota,
    sendMessageStream,
    scanReceipt,
    deleteSession,
    dismissDraft,
    abortStream,
  } = useAiStore();
  const location = useLocation();
  const navigate = useNavigate();
  const autoPrompt = (location.state as { autoPrompt?: string } | null)?.autoPrompt;

  useEffect(() => () => abortStream(), [abortStream]);
  useEffect(() => {
    void fetchQuota();
    const refresh = () => { void fetchQuota(); };
    window.addEventListener("focus", refresh);
    return () => window.removeEventListener("focus", refresh);
  }, [fetchQuota]);

  const resetsAt = quota?.resetsAt;
  useEffect(() => {
    if (!resetsAt) return;
    const delay = Date.parse(resetsAt) - Date.now();
    const timer = window.setTimeout(() => { void fetchQuota(); }, Math.max(0, delay) + 500);
    return () => window.clearTimeout(timer);
  }, [fetchQuota, resetsAt]);

  useEffect(() => {
    let cancelled = false;

    const run = async () => {
      await initAi();
      if (cancelled || !autoPrompt) return;
      const created = await createSession();
      if (cancelled) return;
      navigate(location.pathname, { replace: true, state: null });
      if (created) void sendMessageStream(autoPrompt);
    };

    void run();
    return () => {
      cancelled = true;
    };
  }, [autoPrompt, initAi, createSession, sendMessageStream, navigate, location.key, location.pathname]);
  const [sessionSheetOpen, setSessionSheetOpen] = useState(false);
  const [panel, setPanel] = useState<"scan" | "draft" | "quota" | null>(null);
  const [isDraggingChat, setIsDraggingChat] = useState(false);
  const compact = useIsMobile(1024);

  const handleChatDrop = async (e: React.DragEvent<HTMLElement>) => {
    e.preventDefault();
    setIsDraggingChat(false);
    if (isScanning || isStreaming) return;
    const file = Array.from(e.dataTransfer.files).find((f) =>
      f.type.startsWith("image/")
    );
    if (file) await scanReceipt(file);
  };
  const draftIndex = messages.findLastIndex(
    (message) => Boolean(message.drafts && message.drafts.length > 0) || Boolean(message.draft)
  );
  const draftMessage = draftIndex >= 0 ? messages[draftIndex] : undefined;
  const drafts = draftMessage?.drafts?.length
    ? draftMessage.drafts
    : draftMessage?.draft
      ? [draftMessage.draft]
      : [];
  const usage = quota?.dailyTokenUsagePercent;
  const closeDraft = (subIndex?: number) => {
    dismissDraft(draftIndex, subIndex);
    if (subIndex === undefined || drafts.length <= 1) {
      setPanel(null);
    }
  };

  return (
    <SidebarProvider>
      <AppSidebar />
      <SidebarInset className="flex h-screen min-w-0 flex-col overflow-hidden bg-background">
        <DashboardHeader
          compactTitle={<div className="flex min-w-0 flex-col">
            <h1 className="truncate text-sm font-semibold">Trợ lý MoniQ AI</h1>
            <button type="button" className="min-h-6 text-left text-xs text-muted-foreground hover:text-foreground"
              aria-haspopup="dialog" onClick={() => setPanel("quota")}>
              {usage == null ? "Hạn mức AI" : usage === 100 ? "Đã hết hạn mức" : `Đã dùng ${usage}% hôm nay`}
            </button>
          </div>}
          compactActions={<>
            <Button variant="ghost" size="icon" className="size-11 rounded-lg"
              aria-label="Lịch sử trò chuyện" onClick={() => setSessionSheetOpen(true)}>
              <History className="size-5" />
            </Button>
            <Button variant="ghost" size="icon" className="size-11 rounded-lg"
              disabled={isStreaming} aria-label="Cuộc trò chuyện mới" onClick={createSession}>
              <Plus className="size-5" />
            </Button>
          </>}
        />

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

        <div className="flex min-h-0 flex-1 overflow-hidden lg:p-6">
          <div className="mx-auto flex min-w-0 flex-1 flex-col lg:grid lg:max-w-7xl lg:grid-cols-12 lg:gap-5">
            {/* Cột trái: Quét hóa đơn & Ghim bản nháp giao dịch */}
            {!compact && <section className="hidden min-h-0 flex-col gap-4 lg:col-span-5 lg:flex lg:overflow-y-auto lg:pr-1">
              <AiReceiptScannerCard
                quota={quota}
                isScanning={isScanning}
                disabled={isStreaming}
                onScanReceipt={scanReceipt}
              />

              {drafts.length > 0 ? (
                <div className="flex flex-col gap-3">
                  {drafts.length > 1 && (
                    <div className="flex items-center justify-between px-1">
                      <span className="text-xs font-semibold text-muted-foreground">
                        {drafts.length} bản nháp giao dịch
                      </span>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="h-7 px-2 text-xs text-muted-foreground hover:text-destructive"
                        onClick={() => closeDraft()}
                      >
                        Bỏ qua tất cả
                      </Button>
                    </div>
                  )}
                  {drafts.map((item, subIdx) => (
                    <TransactionDraftCard
                      key={`${draftIndex}-${subIdx}-${item.categoryId ?? ""}-${item.amount}`}
                      draft={item}
                      onDismiss={() => closeDraft(subIdx)}
                    />
                  ))}
                </div>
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
            </section>}

            {/* Cột phải: Khung chat Cố vấn tài chính */}
            <section
              aria-label="Hội thoại AI"
              onDragOver={(e) => {
                if (e.dataTransfer.types.includes("Files")) {
                  e.preventDefault();
                  setIsDraggingChat(true);
                }
              }}
              onDragLeave={(e) => {
                if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
                  setIsDraggingChat(false);
                }
              }}
              onDrop={handleChatDrop}
              className="relative flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden bg-background lg:col-span-7 lg:rounded-xl lg:border lg:border-border lg:bg-card lg:shadow-xs"
            >
              {isDraggingChat && (
                <div className="pointer-events-none absolute inset-0 z-20 flex flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-primary bg-background/85 backdrop-blur-xs">
                  <ReceiptText className="h-8 w-8 text-primary" />
                  <p className="text-sm font-semibold text-foreground">
                    Thả ảnh hóa đơn vào đây để MoniQ AI phân tích
                  </p>
                </div>
              )}
              <div className="hidden shrink-0 items-center justify-between border-b border-border bg-muted/30 px-4 py-3 lg:flex">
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
              </div>

              <AiChatViewport
                key={activeSessionId ?? "new"}
                messages={messages}
                loadingHistory={loadingHistory}
                isStreaming={isStreaming}
                onSelectPrompt={sendMessageStream}
              />

              {drafts.length > 0 && (
                <button type="button" aria-label="Xem bản nháp giao dịch" onClick={() => setPanel("draft")}
                  className="flex min-h-11 shrink-0 items-center gap-2 border-t border-border bg-muted px-4 py-2 text-left text-sm lg:hidden">
                  <ReceiptText className="size-4 shrink-0 text-primary" aria-hidden="true" />
                  <span className="min-w-0 flex-1 font-medium">
                    {drafts.length > 1 ? `${drafts.length} bản nháp giao dịch` : "Bản nháp giao dịch"}
                  </span>
                  <span className="font-semibold text-primary">Xem bản nháp</span>
                </button>
              )}
              <AiChatInputBar
                isStreaming={isStreaming}
                isScanning={isScanning}
                onOpenScanner={() => setPanel("scan")}
                onScanImage={scanReceipt}
                onSendMessage={sendMessageStream}
              />
            </section>
          </div>
        </div>
        {compact && (
          <Sheet open={panel != null} onOpenChange={open => { if (!open) setPanel(null); }}>
            <SheetContent side="bottom" className="mobile-ai-sheet overflow-y-auto overscroll-contain rounded-t-2xl">
              <SheetHeader className="shrink-0 border-b border-border pr-12">
                <SheetTitle>{panel === "scan" ? "Quét hóa đơn" : panel === "draft" ? "Bản nháp giao dịch" : "Hạn mức AI"}</SheetTitle>
                <SheetDescription>
                  {panel === "scan" ? "Chọn ảnh hóa đơn để tạo bản nháp." : panel === "draft" ? "Kiểm tra thông tin trước khi lưu." : "Mức sử dụng chung cho chat và quét hóa đơn."}
                </SheetDescription>
              </SheetHeader>
              <div className="p-4">
                {panel === "scan" && <AiReceiptScannerCard
                  compact quota={quota} isScanning={isScanning} disabled={isStreaming}
                  onScanReceipt={async file => {
                    if (await scanReceipt(file)) setPanel(current => current === "scan" ? "draft" : current);
                  }} />}
                {panel === "draft" && drafts.length > 0 && (
                  <div className="flex flex-col gap-3">
                    {drafts.length > 1 && (
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-muted-foreground">
                          {drafts.length} bản nháp giao dịch
                        </span>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="h-7 px-2 text-xs text-muted-foreground hover:text-destructive"
                          onClick={() => closeDraft()}
                        >
                          Bỏ qua tất cả
                        </Button>
                      </div>
                    )}
                    {drafts.map((item, subIdx) => (
                      <TransactionDraftCard
                        key={`${draftIndex}-${subIdx}-${item.categoryId ?? ""}-${item.amount}`}
                        draft={item}
                        onDismiss={() => closeDraft(subIdx)}
                      />
                    ))}
                  </div>
                )}
                {panel === "quota" && <AiQuotaUsage quota={quota} />}
              </div>
            </SheetContent>
          </Sheet>
        )}
      </SidebarInset>
    </SidebarProvider>
  );
}
