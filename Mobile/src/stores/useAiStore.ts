import { create } from "zustand";
import { getErrorMessage } from "@/lib/errorHandler";
import { toast } from "@/lib/toast";
import { aiService, type UploadReceiptAsset } from "@/services/aiService";
import type { AiMessageItem, AiQuotaResponse, AiSessionItem } from "@/types/ai";

interface MobileAiState {
  sessions: AiSessionItem[];
  activeSessionId: string | null;
  messages: AiMessageItem[];
  quota: AiQuotaResponse | null;
  loadingSessions: boolean;
  loadingHistory: boolean;
  isSending: boolean;
  isScanning: boolean;
  initialized: boolean;

  initAi: (force?: boolean) => Promise<void>;
  fetchQuota: () => Promise<void>;
  selectSession: (sessionId: string) => Promise<void>;
  createSession: () => Promise<void>;
  renameSession: (sessionId: string, title: string) => Promise<boolean>;
  deleteSession: (sessionId: string) => Promise<void>;
  sendMessage: (text: string) => Promise<void>;
  scanReceipt: (asset: UploadReceiptAsset) => Promise<void>;
  dismissDraft: (index: number) => void;
}

export const useAiStore = create<MobileAiState>((set, get) => ({
  sessions: [],
  activeSessionId: null,
  messages: [],
  quota: null,
  loadingSessions: false,
  loadingHistory: false,
  isSending: false,
  isScanning: false,
  initialized: false,

  initAi: async (force = false) => {
    if (!force && get().initialized) return;
    try {
      set({ loadingSessions: true });
      const [sessions, quota] = await Promise.all([
        aiService.getSessions(),
        aiService.getQuota().catch(() => null),
      ]);
      set({ sessions, quota, initialized: true });
      if (sessions.length > 0) {
        await get().selectSession(sessions[0].id);
      } else {
        set({ activeSessionId: null, messages: [] });
      }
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
      // Không chặn giao diện nếu lỗi mạng tạm thời
    }
  },

  selectSession: async (sessionId: string) => {
    set({ activeSessionId: sessionId, loadingHistory: true });
    try {
      const messages = await aiService.getSessionMessages(sessionId);
      set({ messages });
    } catch (error) {
      toast.error(getErrorMessage(error, "Không thể tải lịch sử phiên trò chuyện."));
    } finally {
      set({ loadingHistory: false });
    }
  },

  createSession: async () => {
    try {
      const created = await aiService.createSession();
      set((state) => ({
        sessions: [created, ...state.sessions],
        activeSessionId: created.id,
        messages: [],
      }));
      toast.success("Đã tạo phiên trò chuyện mới.");
    } catch (error) {
      toast.error(getErrorMessage(error, "Không thể tạo phiên trò chuyện mới."));
    }
  },

  renameSession: async (sessionId: string, title: string) => {
    try {
      const updated = await aiService.renameSession(sessionId, title);
      set((state) => ({
        sessions: state.sessions.map((s) => (s.id === sessionId ? updated : s)),
      }));
      toast.success("Đã đổi tên phiên trò chuyện.");
      return true;
    } catch (error) {
      toast.error(getErrorMessage(error, "Không thể đổi tên phiên trò chuyện."));
      return false;
    }
  },

  deleteSession: async (sessionId: string) => {
    try {
      await aiService.deleteSession(sessionId);
      const remaining = get().sessions.filter((s) => s.id !== sessionId);
      set({ sessions: remaining });

      if (get().activeSessionId === sessionId) {
        if (remaining.length > 0) {
          await get().selectSession(remaining[0].id);
        } else {
          set({ activeSessionId: null, messages: [] });
        }
      }
      toast.success("Đã xóa phiên trò chuyện.");
    } catch (error) {
      toast.error(getErrorMessage(error, "Không thể xóa phiên trò chuyện."));
    }
  },

  sendMessage: async (text: string) => {
    const trimmed = text.trim();
    const { isSending, quota, activeSessionId } = get();
    if (!trimmed || isSending) return;
    if (quota && quota.dailyChatRemaining <= 0) {
      toast.error("Bạn đã hết lượt hỏi AI trong ngày hôm nay.");
      return;
    }

    const userMsg: AiMessageItem = {
      id: `u-${Date.now()}`,
      role: "user",
      content: trimmed,
    };
    const assistantId = `a-${Date.now()}`;
    const placeholder: AiMessageItem = {
      id: assistantId,
      role: "assistant",
      content: "Đang phân tích dữ liệu...",
      isStreaming: true,
    };

    set((state) => ({
      messages: [...state.messages, userMsg, placeholder],
      isSending: true,
    }));

    try {
      const payload = await aiService.chat(trimmed, activeSessionId);
      set((state) => {
        const resolvedId = payload.sessionId ?? state.activeSessionId;
        const resolvedTitle = payload.sessionTitle;
        let nextSessions = state.sessions;

        if (resolvedId) {
          const exists = state.sessions.some((s) => s.id === resolvedId);
          if (exists) {
            nextSessions = state.sessions.map((s) =>
              s.id === resolvedId
                ? {
                    ...s,
                    title: resolvedTitle || s.title,
                    lastMessageAt: payload.timestamp || new Date().toISOString(),
                  }
                : s
            );
          } else {
            nextSessions = [
              {
                id: resolvedId,
                title: resolvedTitle || trimmed.slice(0, 50),
                lastMessageAt: payload.timestamp || new Date().toISOString(),
              },
              ...state.sessions,
            ];
          }
        }

        return {
          activeSessionId: resolvedId ?? null,
          sessions: nextSessions,
          messages: state.messages.map((m) =>
            m.id === assistantId
              ? {
                  ...m,
                  content: payload.reply || "Đã hoàn tất xử lý yêu cầu.",
                  draft: payload.draft,
                  isStreaming: false,
                }
              : m
          ),
        };
      });
      void get().fetchQuota();
    } catch (error) {
      const errMsg = getErrorMessage(error, "Không thể kết nối tới Trợ lý AI.");
      set((state) => ({
        messages: state.messages.map((m) =>
          m.id === assistantId ? { ...m, content: errMsg, isStreaming: false } : m
        ),
      }));
      toast.error(errMsg);
    } finally {
      set({ isSending: false });
    }
  },

  scanReceipt: async (asset: UploadReceiptAsset) => {
    const { isScanning, quota } = get();
    if (isScanning) return;
    if (quota && quota.dailyScanRemaining <= 0) {
      toast.error("Bạn đã hết lượt quét hóa đơn trong ngày hôm nay.");
      return;
    }

    try {
      set({ isScanning: true });
      const res = await aiService.scanReceipt(asset);
      const summary = `Đã quét hóa đơn${res.merchantName ? ` tại ${res.merchantName}` : ""}: ${res.amount.toLocaleString("vi-VN")} ₫.`;
      const msg: AiMessageItem = {
        id: `scan-${Date.now()}`,
        role: "assistant",
        content: summary,
        draft: {
          type: "EXPENSE",
          amount: res.amount,
          categoryId: res.suggestedCategoryId,
          categoryName: res.suggestedCategoryName,
          note: res.note || res.merchantName,
          transactionDate: res.transactionDate,
        },
      };
      set((state) => ({ messages: [...state.messages, msg] }));
      void get().fetchQuota();
    } catch (error) {
      toast.error(getErrorMessage(error, "Không thể quét ảnh hóa đơn."));
    } finally {
      set({ isScanning: false });
    }
  },

  dismissDraft: (index: number) => {
    set((state) => ({
      messages: state.messages.map((m, i) => (i === index ? { ...m, draft: undefined } : m)),
    }));
  },
}));
