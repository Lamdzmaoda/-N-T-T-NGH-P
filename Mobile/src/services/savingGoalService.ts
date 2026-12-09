import api from '@/lib/axios';
import type { ApiResponse } from '@/types/api';
import type {
  SavingDepositRequest,
  SavingFulfillRequest,
  SavingGoalRequest,
  SavingGoalResponse,
  SavingGoalUpdateRequest,
  SavingWithdrawRequest,
} from '@/types/saving';

export const savingGoalService = {
  getMyGoals: async (): Promise<SavingGoalResponse[]> => {
    const res = await api.get<ApiResponse<SavingGoalResponse[]>>('/savings-goals');
    return res.data.result ?? [];
  },

  getGoalById: async (id: string): Promise<SavingGoalResponse> => {
    const res = await api.get<ApiResponse<SavingGoalResponse>>(`/savings-goals/${id}`);
    return res.data.result!;
  },

  createGoal: async (data: SavingGoalRequest): Promise<SavingGoalResponse> => {
    const res = await api.post<ApiResponse<SavingGoalResponse>>('/savings-goals', data);
    return res.data.result!;
  },

  updateGoal: async (id: string, data: SavingGoalUpdateRequest): Promise<SavingGoalResponse> => {
    const res = await api.put<ApiResponse<SavingGoalResponse>>(`/savings-goals/${id}`, data);
    return res.data.result!;
  },

  depositMoney: async (id: string, data: SavingDepositRequest): Promise<SavingGoalResponse> => {
    const res = await api.post<ApiResponse<SavingGoalResponse>>(
      `/savings-goals/${id}/deposit`,
      data,
    );
    return res.data.result!;
  },

  withdrawMoney: async (id: string, data: SavingWithdrawRequest): Promise<SavingGoalResponse> => {
    const res = await api.post<ApiResponse<SavingGoalResponse>>(
      `/savings-goals/${id}/withdraw`,
      data,
    );
    return res.data.result!;
  },

  fulfillGoal: async (id: string, data: SavingFulfillRequest): Promise<SavingGoalResponse> => {
    const res = await api.post<ApiResponse<SavingGoalResponse>>(
      `/savings-goals/${id}/fulfill`,
      data,
    );
    return res.data.result!;
  },

  deleteGoal: async (id: string, destinationWalletId?: string): Promise<void> => {
    const query = destinationWalletId
      ? `?destinationWalletId=${encodeURIComponent(destinationWalletId)}`
      : '';
    await api.delete<ApiResponse<void>>(`/savings-goals/${id}${query}`);
  },
};
