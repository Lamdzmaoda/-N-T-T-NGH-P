import { create } from "zustand";
import { toast } from "sonner";
import { getErrorMessage } from "@/lib/errorHandler";
import { aiService } from "@/services/aiService";
import type { AiMessageItem } from "@/types/ai";
import type { AiState } from "@/types/store";

let activeAbortController: AbortController | null = null;

export const useAiStore = create<AiState>((set, get) => ({
  messages: [],
  quota: null,
  loadingHistory: false,
  isStreaming: false,
  isScanning: false,
  initialized: false,

  initAi: async (force = false) => {
    if (!force && get().initialized) return;
    try {
      set({ loadingHistory: true });
      const [messages, quota] = await Promise.all([
        aiService.getHistory(),
        aiService.getQuota(),
      ]);
      set({ messages, quota, initialized: true });
    } catch (error) {
      toast.error(getErrorMessage(error, "Không thể tải dữ liệu Trợ lý AI."));
    } finally {
      set({ loadingHistory: false });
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

  sendMessageStream: async (text: string) => {
    const { isStreaming, quota } = get();
    if (isStreaming) return;
    if (quota && quota.dailyChatRemaining <= 0) {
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
      await aiService.streamChat(text, {
        signal: controller.signal,
        onChunk: (chunkText) => {
          set((state) => ({
            messages: state.messages.map((m) =>
              m.id === assistantId ? { ...m, content: m.content + chunkText } : m
            ),
          }));
        },
        onDone: (payload) => {
          set((state) => ({
            messages: state.messages.map((m) =>
              m.id === assistantId
                ? { ...m, isStreaming: false, draft: payload.draft }
                : m
            ),
          }));
          get().fetchQuota();
        },
        onError: (errMsg) => {
          set((state) => ({
            messages: state.messages.map((m) =>
              m.id === assistantId
                ? { ...m, isStreaming: false, content: m.content || errMsg }
                : m
            ),
          }));
          toast.error(errMsg);
          get().fetchQuota();
        },
      });
    } catch (error) {
      if ((error as Error)?.name !== "AbortError") {
        const msg = getErrorMessage(error, "Không thể kết nối tới MoniQ AI.");
        set((state) => ({
          messages: state.messages.map((m) =>
            m.id === assistantId
              ? { ...m, isStreaming: false, content: m.content || msg }
              : m
          ),
        }));
        toast.error(msg);
      }
    } finally {
      if (activeAbortController === controller) {
        activeAbortController = null;
      }
      set({ isStreaming: false });
    }
  },

  scanReceipt: async (file: File) => {
    if (file.size > 5 * 1024 * 1024) {
      toast.error("Ảnh hóa đơn tối đa 5MB.");
      return;
    }

    set({ isScanning: true });
    try {
      const scan = await aiService.scanReceipt(file);
      const scanMsg: AiMessageItem = {
        id: `scan-${Date.now()}`,
        role: "assistant",
        content: `Đã quét hóa đơn${
          scan.merchantName ? ` tại ${scan.merchantName}` : ""
        }. Kiểm tra lại thông tin bên dưới và bấm Xác nhận lưu:`,
        draft: {
          type: "EXPENSE",
          amount: Number(scan.amount || 0),
          categoryId: scan.suggestedCategoryId,
          categoryName: scan.suggestedCategoryName,
          note: scan.note || scan.merchantName || "Quét từ hóa đơn",
          transactionDate: scan.transactionDate,
        },
      };
      set((state) => ({ messages: [...state.messages, scanMsg] }));
      get().fetchQuota();
    } catch (error) {
      toast.error(getErrorMessage(error, "Không thể quét ảnh hóa đơn."));
    } finally {
      set({ isScanning: false });
    }
  },

  clearHistory: async () => {
    try {
      await aiService.clearHistory();
      set({ messages: [] });
      toast.success("Đã làm mới cuộc trò chuyện.");
    } catch (error) {
      toast.error(getErrorMessage(error, "Không thể xóa lịch sử trò chuyện."));
    }
  },

  dismissDraft: (index: number) => {
    set((state) => ({
      messages: state.messages.map((m, idx) =>
        idx === index ? { ...m, draft: undefined } : m
      ),
    }));
  },
}));