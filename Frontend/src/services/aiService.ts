import axios from "axios";
import api from "@/lib/axios";
import { useAuthStore } from "@/stores/useAuthStore";
import type { ApiResponse } from "@/types/api";
import type {
  AiChatResponse,
  AiMessageItem,
  AiQuotaResponse,
  ReceiptScanResponse,
} from "@/types/ai";

const BASE_URL =
  import.meta.env.MODE === "development" ? "http://localhost:8080/api" : "/api";

interface StreamHandlers {
  onChunk: (text: string) => void;
  onDone: (payload: AiChatResponse) => void;
  onError: (message: string) => void;
  signal?: AbortSignal;
}

async function openStreamRequest(
  message: string,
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
    body: JSON.stringify({ message }),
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

  if (dataLines.length === 0) return;
  const rawData = dataLines.join("\n");

  try {
    const parsed = JSON.parse(rawData);
    if (eventName === "chunk") {
      if (typeof parsed?.text === "string") handlers.onChunk(parsed.text);
    } else if (eventName === "done") {
      handlers.onDone(parsed as AiChatResponse);
    } else if (eventName === "error") {
      handlers.onError(
        parsed?.message || "Trợ lý AI gặp sự cố khi xử lý yêu cầu."
      );
    }
  } catch {
    if (eventName === "chunk") handlers.onChunk(rawData);
  }
}

export const aiService = {
  getHistory: async (): Promise<AiMessageItem[]> => {
    const res = await api.get<ApiResponse<AiMessageItem[]>>("/ai/history");
    return res.data.result ?? [];
  },

  clearHistory: async (): Promise<void> => {
    await api.delete("/ai/history");
  },

  getQuota: async (): Promise<AiQuotaResponse> => {
    const res = await api.get<ApiResponse<AiQuotaResponse>>("/ai/quota");
    return res.data.result!;
  },

  scanReceipt: async (file: File): Promise<ReceiptScanResponse> => {
    const formData = new FormData();
    formData.append("file", file);
    const res = await api.post<ApiResponse<ReceiptScanResponse>>(
      "/ai/scan-receipt",
      formData,
      { headers: { "Content-Type": "multipart/form-data" } }
    );
    return res.data.result!;
  },

  streamChat: async (message: string, handlers: StreamHandlers) => {
    let token = useAuthStore.getState().token;
    let response = await openStreamRequest(message, token, handlers.signal);

    if (response.status === 401) {
      const refreshRes = await axios.post(
        `${BASE_URL}/auth/refresh`,
        {},
        { withCredentials: true }
      );
      const newToken = refreshRes.data?.result?.accessToken;
      if (newToken) {
        useAuthStore.getState().setAccessToken(newToken);
        token = newToken;
        response = await openStreamRequest(message, token, handlers.signal);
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

    while (true) {
      const { value, done } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const blocks = buffer.split(/\r?\n\r?\n/);
      buffer = blocks.pop() ?? "";

      for (const block of blocks) {
        if (block.trim()) dispatchSseBlock(block, handlers);
      }
    }

    if (buffer.trim()) {
      dispatchSseBlock(buffer, handlers);
    }
  },
};