import { BASE_URL } from "@/lib/apiConfig";
import { refreshSession } from "@/lib/session";
import api from "@/lib/axios";
import { useAuthStore } from "@/stores/useAuthStore";
import type { ApiResponse } from "@/types/api";
import type {
  AiChatResponse,
  AiMessageItem,
  AiQuotaResponse,
  AiSessionItem,
  ReceiptScanResponse,
} from "@/types/ai";



interface StreamHandlers {
  onChunk: (text: string) => void;
  onDone: (payload: AiChatResponse) => void;
  onError: (message: string) => void;
  signal?: AbortSignal;
}

async function openStreamRequest(
  message: string,
  sessionId: string | null,
  token: string | null,
  signal?: AbortSignal
): Promise<Response> {
  return fetch(`${BASE_URL}/ai/chat/stream`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "text/event-stream",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    credentials: "include",
    body: JSON.stringify({ message , sessionId}),
    signal,
  });
}


function dispatchSseBlock(block: string, handlers: StreamHandlers) {
  let eventName = "message";
  const dataLines: string[] = [];

  for (const rawLine of block.split(/\r?\n/)) {
    if (rawLine.startsWith("event:")) {
      eventName = rawLine.slice(6).trim();
    } else if (rawLine.startsWith("data:")) {
      dataLines.push(rawLine.slice(5).trim());
    }
  }

  if (dataLines.length === 0) return false;
  const rawData = dataLines.join("\n");

  try {
    const parsed = JSON.parse(rawData);
    if (eventName === "chunk") {
      if (typeof parsed?.text === "string") handlers.onChunk(parsed.text);
    } else if (eventName === "done") {
      handlers.onDone(parsed as AiChatResponse);
      return true;
    } else if (eventName === "error") {
      handlers.onError(
        parsed?.message || "Trợ lý AI gặp sự cố khi xử lý yêu cầu."
      );
      return true;
    }
  } catch {
    if (eventName === "chunk") handlers.onChunk(rawData);
  }
  return false;
}

export const aiService = {
 getSessions: async (): Promise<AiSessionItem[]> => {
    const res = await api.get<ApiResponse<AiSessionItem[]>>("/ai/sessions");
    return res.data.result ?? [];
  },

  createSession: async (): Promise<AiSessionItem> => {
    const res = await api.post<ApiResponse<AiSessionItem>>("/ai/sessions");
    return res.data.result!;
  },
  renameSession: async (sessionId: string, title: string): Promise<AiSessionItem> => {
    const res = await api.patch<ApiResponse<AiSessionItem>>(
      `/ai/sessions/${sessionId}`,
      { title }
    );
    return res.data.result!;
  },

  deleteSession: async (sessionId: string): Promise<void> => {
    await api.delete(`/ai/sessions/${sessionId}`);
  },

  getSessionMessages: async (sessionId: string): Promise<AiMessageItem[]> => {
    const res = await api.get<ApiResponse<AiMessageItem[]>>(
      `/ai/sessions/${sessionId}/messages`
    );
    return res.data.result ?? [];
  },

  getQuota: async (): Promise<AiQuotaResponse> => {
    const res = await api.get<ApiResponse<AiQuotaResponse>>("/ai/quota");
    return res.data.result!;
  },

  chat: async (message: string, sessionId?: string | null): Promise<AiChatResponse> => {
    const res = await api.post<ApiResponse<AiChatResponse>>("/ai/chat", {
      message,
      sessionId: sessionId || undefined,
    });
    return res.data.result!;
  },

  scanReceipt: async (file: File, sessionId?: string | null): Promise<ReceiptScanResponse> => {
    const formData = new FormData();
    formData.append("file", file);
    if (sessionId) {
      formData.append("sessionId", sessionId);
    }
    const res = await api.post<ApiResponse<ReceiptScanResponse>>(
      "/ai/scan-receipt",
      formData,
      { headers: { "Content-Type": "multipart/form-data" } }
    );
    return res.data.result!;
  },
  
  streamChat: async (message: string,sessionId: string | null, handlers: StreamHandlers) => {
    let token = useAuthStore.getState().token;
     let response = await openStreamRequest(message, sessionId, token, handlers.signal);

    if (response.status === 401 && token && useAuthStore.getState().token === token) {
      const newToken = await refreshSession(token);
      if (useAuthStore.getState().token !== token && useAuthStore.getState().token !== newToken) {
        throw new Error("Phiên đăng nhập đã thay đổi");
      }
      if (newToken) {
        useAuthStore.getState().setAccessToken(newToken);
        token = newToken;
        response = await openStreamRequest(message, sessionId, token, handlers.signal);
      }
    }

    if (!response.ok || !response.body) {
      let errMsg = "Không thể kết nối tới Trợ lý MoniQ AI.";
      try {
        const errJson = await response.json();
        if (errJson?.message) errMsg = errJson.message;
      } catch {
        // Bỏ qua nếu response không phải JSON
      }
      throw new Error(errMsg);
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder("utf-8");
    let buffer = "";
    let receivedTerminalEvent = false;

    while (true) {
      const { value, done } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const blocks = buffer.split(/\r?\n\r?\n/);
      buffer = blocks.pop() ?? "";

      for (const block of blocks) {
        if (block.trim() && dispatchSseBlock(block, handlers)) receivedTerminalEvent = true;
      }
    }

    buffer += decoder.decode();
    if (buffer.trim() && dispatchSseBlock(buffer, handlers)) receivedTerminalEvent = true;
    if (!receivedTerminalEvent && !handlers.signal?.aborted) {
      handlers.onError("Kết nối kết thúc trước khi trợ lý trả lời xong. Vui lòng thử lại.");
    }
  },
};
