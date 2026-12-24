import { create } from "zustand";
import { toast } from "sonner";
import { getErrorMessage } from "@/lib/errorHandler";
import { transactionService } from "@/services/transactionService";
import { useWalletStore } from "./useWalletStore";
import { aiService } from "@/services/aiService";
import type { AiMessageItem } from "@/types/ai";
import type { AiState } from "@/types/store";

let historyRequest = 0;
let activeAbortController: AbortController | null = null;

export const useAiStore = create<AiState>((set, get) => ({
  draftStatus: new Map(),
  async saveDraft(draft, input) {
    if (get().draftStatus.has(draft)) return false;
    set(state => ({ draftStatus: new Map(state.draftStatus).set(draft, "saving") }));
    try {
      await transactionService.createTransaction(input);
    } catch (error) {
      if (get().draftStatus.has(draft)) {
        const draftStatus = new Map(get().draftStatus);
        draftStatus.delete(draft);
        set({ draftStatus });
        toast.error(getErrorMessage(error, "Không thể lưu giao dịch."));
      }
      return false;
    }
    // A refresh failure must not make a confirmed transaction eligible for a second POST.
    if (get().draftStatus.has(draft)) {
      set(state => ({ draftStatus: new Map(state.draftStatus).set(draft, "saved") }));
    }
    const wallets = useWalletStore.getState();
    await Promise.allSettled([wallets.fetchMyWallets(), wallets.fetchTotalBalance()]);
    toast.success("Đã lưu giao dịch vào sổ thu chi.");
    return true;
  },
  sessions: [],
  activeSessionId: null,
  messages: [],
  quota: null,
  loadingSessions: false,
  loadingHistory: false,
  isStreaming: false,
  isScanning: false,
  initialized: false,

  initAi: async (force = false) => {
    if (!force && get().initialized) {
      // Refresh the session list without replacing live messages or unsaved drafts.
      const previous = get().sessions;
      try {
        const sessions = await aiService.getSessions();
        if (get().sessions !== previous || get().isStreaming || get().isScanning) return;
        set({ sessions });
        const active = get().activeSessionId;
        if (active && !sessions.some(session => session.id === active)) {
          if (sessions.length) await get().selectSession(sessions[0].id);
          else set({ messages: [], activeSessionId: null, draftStatus: new Map() });
        }
      } catch (error) {
        toast.error(getErrorMessage(error, "Không thể làm mới danh sách phiên trò chuyện."));
      }
      return;
    }
    try {
      set({ loadingSessions: true });
      const [sessions, quota] = await Promise.all([
        aiService.getSessions(),
        aiService.getQuota(),
      ]);
      set({ sessions, quota, initialized: true });
      if (sessions.length > 0) await get().selectSession(sessions[0].id);
    } catch (error) {
      toast.error(getErrorMessage(error, "Không thể tải dữ liệu Trợ lý AI."));
    } finally {
      set({ loadingSessions: false });
    }
  },

  fetchQuota: async () => {
    try {
      const quota = await aiService.getQuota();
      set({ quota });
    } catch {
      // Không chặn UI nếu làm mới quota lỗi tạm thời
    }
  },

  abortStream: () => {
    activeAbortController?.abort();
    activeAbortController = null;
    set({ isStreaming: false });
  },
  selectSession: async (sessionId: string) => {
    get().abortStream();
    const request = ++historyRequest;
    set({ activeSessionId: sessionId, loadingHistory: true });
    const current = () => request === historyRequest && get().activeSessionId === sessionId;
    try {
      const messages = await aiService.getSessionMessages(sessionId);
      if (current()) set({ messages, draftStatus: new Map() });
    } catch (error) {
      if (current()) toast.error(getErrorMessage(error, "Không thể tải lịch sử phiên trò chuyện."));
    } finally {
      if (current()) set({ loadingHistory: false });
    }
  },
  createSession: async () => {
    get().abortStream();
    try {
      const created = await aiService.createSession();
      set((state) => ({
        sessions: [created, ...state.sessions],
        activeSessionId: created.id,
        draftStatus: new Map(),
        loadingHistory: false,
        messages: [],
      }));
      return true;
    } catch (error) {
      toast.error(getErrorMessage(error, "Không thể tạo phiên trò chuyện mới."));
      return false;
    }
  },
  renameSession: async (sessionId: string, title: string) => {
    try {
      const updated = await aiService.renameSession(sessionId, title);
      set((state) => ({
        sessions: state.sessions.map((s) => (s.id === sessionId ? updated : s)),
      }));
      toast.success("Đã đổi tên phiên trò chuyện.");
    } catch (error) {
      toast.error(getErrorMessage(error, "Không thể đổi tên phiên trò chuyện."));
    }
  },
  deleteSession: async (sessionId: string) => {
    if (get().activeSessionId === sessionId) {
      get().abortStream();
    }
    try {
      await aiService.deleteSession(sessionId);
      const remaining = get().sessions.filter((s) => s.id !== sessionId);
      set({ sessions: remaining });

      if (get().activeSessionId === sessionId) {
        if (remaining.length > 0) {
          await get().selectSession(remaining[0].id);
        } else {
          set({ activeSessionId: null, messages: [], loadingHistory: false, draftStatus: new Map() });
        }
      }
      toast.success("Đã xóa phiên trò chuyện.");
    } catch (error) {
      toast.error(getErrorMessage(error, "Không thể xóa phiên trò chuyện."));
    }
  },
  sendMessageStream: async (text: string) => {
    const { isStreaming, quota, activeSessionId } = get();
    if (isStreaming) return;
    const quotaIsCurrent = !quota?.resetsAt || Date.parse(quota.resetsAt) > Date.now();
    if (quotaIsCurrent && quota && quota.dailyChatRemaining <= 0) {
      toast.error("Bạn đã hết lượt hỏi AI trong ngày hôm nay.");
      return;
    }

    const userMsg: AiMessageItem = {
      id: `u-${Date.now()}`,
      role: "user",
      content: text,
    };
    const assistantId = `a-${Date.now()}`;
    const assistantPlaceholder: AiMessageItem = {
      id: assistantId,
      role: "assistant",
      content: "",
      isStreaming: true,
    };

    set((state) => ({
      messages: [...state.messages, userMsg, assistantPlaceholder],
      isStreaming: true,
    }));

    activeAbortController?.abort();
    const controller = new AbortController();
    activeAbortController = controller;

    try {
      await aiService.streamChat(text, activeSessionId, {
        signal: controller.signal,
        onChunk: (chunkText) => {
          if (controller.signal.aborted) return;
          set((state) => ({
            messages: state.messages.map((m) =>
              m.id === assistantId ? { ...m, content: m.content + chunkText } : m
            ),
          }));
        },
        onDone: (payload) => {
          if (controller.signal.aborted) return;
          set((state) => {
            const resolvedId = payload.sessionId ?? state.activeSessionId;
            const resolvedTitle = payload.sessionTitle;
            let nextSessions = state.sessions;

            if (resolvedId) {
              const exists = state.sessions.some((s) => s.id === resolvedId);
              if (exists) {
                nextSessions = state.sessions
                  .map((s) =>
                    s.id === resolvedId
                      ? {
                          ...s,
                          title: resolvedTitle || s.title,
                          lastMessageAt: payload.timestamp || new Date().toISOString(),
                        }
                      : s
                  )
                  .sort((a, b) =>
                    (b.lastMessageAt || "").localeCompare(a.lastMessageAt || "")
                  );
              } else {
                nextSessions = [
                  {
                    id: resolvedId,
                    title: resolvedTitle || text.slice(0, 50),
                    lastMessageAt: payload.timestamp || new Date().toISOString(),
                  },
                  ...state.sessions,
                ];
              }
            }

            return {
              activeSessionId: resolvedId,
              sessions: nextSessions,
              messages: state.messages.map((m) =>
                m.id === assistantId
                  ? {
                      ...m,
                      isStreaming: false,
                      draft: payload.draft,
                      drafts: payload.drafts,
                      truncated: payload.truncated,
                    }
                  : m
              ),
            };
          });
          get().fetchQuota();
        },
        onError: (errMsg) => {
          if (controller.signal.aborted) return;
          set((state) => ({
            messages: state.messages.map((m) =>
              m.id === assistantId
                ? { ...m, isStreaming: false, interrupted: Boolean(m.content), content: m.content || errMsg }
                : m
            ),
          }));
          toast.error(errMsg);
          get().fetchQuota();
        },
      });
    } catch (error) {
      if (!controller.signal.aborted && (error as Error)?.name !== "AbortError") {
        const msg = getErrorMessage(error, "Không thể kết nối tới MoniQ AI.");
        set((state) => ({
          messages: state.messages.map((m) =>
            m.id === assistantId
                ? { ...m, isStreaming: false, interrupted: Boolean(m.content), content: m.content || msg }
              : m
          ),
        }));
        toast.error(msg);
        get().fetchQuota();
      }
    } finally {
      if (activeAbortController === controller) {
        activeAbortController = null;
        set({ isStreaming: false });
      }
    }
  },

  scanReceipt: async (file: File) => {
    if (file.size > 5 * 1024 * 1024) {
      toast.error("Ảnh hóa đơn tối đa 5MB.");
      return false;
    }

    set({ isScanning: true });
    try {
      const scan = await aiService.scanReceipt(file, get().activeSessionId);
      if (scan.isFinancialDocument === false || !scan.amount || Number(scan.amount) <= 0) {
        toast.warning(
          scan.nonReceiptReason ||
            "Ảnh không phải hóa đơn hoặc chứng từ liên quan đến tiền nên không tạo bản nháp."
        );
        return false;
      }
      const formatVnd = (n: number) =>
        new Intl.NumberFormat("vi-VN").format(Number(n || 0)) + " đ";

      let content = `Đã quét hóa đơn${
        scan.merchantName ? ` tại **${scan.merchantName}**` : ""
      } (Tổng: **${formatVnd(scan.amount)}**).`;

      if (scan.items && scan.items.length > 0) {
        const rows = scan.items
          .map(
            (item) =>
              `- ${item.name} — *${item.suggestedCategoryName || "Khác"}*: **${formatVnd(item.amount)}**`
          )
          .join("\n");
        content += `\n\n**Chi tiết từng sản phẩm:**\n${rows}\n\nBạn có thể nhắn lại trong phiên này để tách/gộp món (VD: *"Gộp các món ăn lại, để riêng đồ dùng cá nhân"*), hoặc bấm **Xác nhận lưu** bên dưới để ghi gộp cả hóa đơn:`;
      } else {
        content += " Kiểm tra lại thông tin bên dưới và bấm Xác nhận lưu:";
      }

      const imageUrl = URL.createObjectURL(file);
      const userImageMsg: AiMessageItem = {
        id: `scan-u-${Date.now()}`,
        role: "user",
        content: `Đã gửi ảnh hóa đơn: ${file.name}`,
        imageUrl,
      };
      const scanMsg: AiMessageItem = {
        id: `scan-${Date.now()}`,
        role: "assistant",
        content,
        draft: {
          type: "EXPENSE",
          amount: Number(scan.amount || 0),
          categoryId: scan.suggestedCategoryId,
          categoryName: scan.suggestedCategoryName,
          note: scan.note || scan.merchantName || "Quét từ hóa đơn",
          transactionDate: scan.transactionDate,
        },
      };

      set((state) => {
        const resolvedId = scan.sessionId || state.activeSessionId;
        let nextSessions = state.sessions;
        if (resolvedId && !state.sessions.some((s) => s.id === resolvedId)) {
          nextSessions = [
            {
              id: resolvedId,
              title: scan.sessionTitle || scan.merchantName || "Quét hóa đơn",
              lastMessageAt: new Date().toISOString(),
            },
            ...state.sessions,
          ];
        }
        return {
          activeSessionId: resolvedId,
          sessions: nextSessions,
          messages: [...state.messages, userImageMsg, scanMsg],
        };
      });
      return true;
    } catch (error) {
      toast.error(getErrorMessage(error, "Không thể quét ảnh hóa đơn."));
      return false;
    } finally {
      set({ isScanning: false });
      get().fetchQuota();
    }
  },

  dismissDraft: (index: number, draftSubIndex?: number) => {
    set((state) => ({
      messages: state.messages.map((m, idx) => {
        if (idx !== index) return m;
        if (draftSubIndex !== undefined && m.drafts && m.drafts.length > 0) {
          const nextDrafts = m.drafts.filter((_, i) => i !== draftSubIndex);
          return {
            ...m,
            drafts: nextDrafts.length > 0 ? nextDrafts : undefined,
            draft: nextDrafts.length > 0 ? nextDrafts[nextDrafts.length - 1] : undefined,
          };
        }
        return { ...m, draft: undefined, drafts: undefined };
      }),
    }));
  },
}));
