import api from "@/lib/axios";
import type {
  AiChatResponse,
  AiMessageItem,
  AiQuotaResponse,
  AiSessionItem,
  ReceiptScanResponse,
} from "@/types/ai";
import type { ApiResponse } from "@/types/api";

export interface UploadReceiptAsset {
  uri: string;
  name?: string;
  type?: string;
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
    const res = await api.patch<ApiResponse<AiSessionItem>>(`/ai/sessions/${sessionId}`, {
      title,
    });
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

  chat: async (message: string, sessionId: string | null): Promise<AiChatResponse> => {
    const res = await api.post<ApiResponse<AiChatResponse>>(
      "/ai/chat",
      { message, sessionId: sessionId ?? undefined },
      { timeout: 60000 }
    );
    return res.data.result!;
  },

  scanReceipt: async (asset: UploadReceiptAsset): Promise<ReceiptScanResponse> => {
    const formData = new FormData();
    formData.append("file", {
      uri: asset.uri,
      name: asset.name ?? `receipt-${Date.now()}.jpg`,
      type: asset.type ?? "image/jpeg",
    } as unknown as Blob);
    const res = await api.post<ApiResponse<ReceiptScanResponse>>(
      "/ai/scan-receipt",
      formData,
      {
        headers: { "Content-Type": "multipart/form-data" },
        timeout: 60000,
      }
    );
    return res.data.result!;
  },
};
