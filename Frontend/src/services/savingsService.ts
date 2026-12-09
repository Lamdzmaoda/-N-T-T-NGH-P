import api from "@/lib/axios";
import type { ApiResponse } from "@/types/api";
import type { SavingDepositRequest, SavingFulfillRequest, SavingGoal, SavingGoalRequest, SavingGoalUpdateRequest, SavingWithdrawRequest } from "@/types/saving";

const endpoint = "/savings-goals";

export const savingsService = {
  getSavings: async (signal?: AbortSignal): Promise<SavingGoal[]> => {
    const { data } = await api.get<ApiResponse<SavingGoal[]>>(endpoint, { signal });
    return data.result ?? [];
  },
  createSaving : async(data: SavingGoalRequest): Promise<SavingGoal> => {
    const { data: response } = await api.post<ApiResponse<SavingGoal>>(endpoint, data);
    return response.result!;
  },
  updateSaving :async(id: string, data: SavingGoalUpdateRequest): Promise<SavingGoal> => {
    const { data: response } = await api.put<ApiResponse<SavingGoal>>(`${endpoint}/${id}`, data);
    return response.result!;
  },
  getBySavingById : async(id: string): Promise<SavingGoal> => {
    const { data } = await api.get<ApiResponse<SavingGoal>>(`${endpoint}/${id}`);
    if (!data.result) throw new Error("Không có thông tin mục tiêu tiết kiệm.");
    return data.result;
  },
  deposit: async(id: string, data: SavingDepositRequest): Promise<SavingGoal> => {
    const { data: response } = await api.post<ApiResponse<SavingGoal>>(`${endpoint}/${id}/deposit`, data);
    return response.result!;
  },
  withdraw: async(id: string, data: SavingWithdrawRequest): Promise<SavingGoal> => {
    const { data: response } = await api.post<ApiResponse<SavingGoal>>(`${endpoint}/${id}/withdraw`, data);
    return response.result!;
  },
  fulfill: async(id: string, data: SavingFulfillRequest): Promise<SavingGoal> => {
    const { data: response } = await api.post<ApiResponse<SavingGoal>>(`${endpoint}/${id}/fulfill`, data);
    return response.result!;
  },
  deleteSaving: async(id: string, destinationWalletId?: string): Promise<void> => {
    const url = destinationWalletId ? `${endpoint}/${id}?destinationWalletId=${destinationWalletId}` : `${endpoint}/${id}`;
    await api.delete(url);
  }
};
