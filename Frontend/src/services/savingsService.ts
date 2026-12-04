import api from "@/lib/axios";
import type { ApiResponse } from "@/types/api";

export type SavingStatus = "IN_PROGRESS" | "COMPLETED" | "FULFILLED" | "CANCELLED";

export interface SavingGoalInput {
  name: string;
  targetAmount: number;
  targetDate?: string;
  sourceWalletId?: string;
  initialAmount?: number;
}

export interface SavingGoal extends SavingGoalInput {
  id: string;
  walletId: string;
  currentAmount: number;
  progressPercentage: number;
  status: SavingStatus;
  color?: string;
}

interface TransferInput {
  walletId: string;
  amount: number;
  note?: string;
}

const endpoint = "/savings-goals";

export const savingsService = {
  async list(signal?: AbortSignal) {
    const { data } = await api.get<ApiResponse<SavingGoal[]>>(endpoint, { signal });
    return data.result ?? [];
  },
  async create(input: SavingGoalInput) {
    await api.post(endpoint, input);
  },
  async edit(id: string, input: SavingGoalInput) {
    await api.put(`${endpoint}/${id}`, input);
  },
  async transfer(id: string, direction: "deposit" | "withdraw", input: TransferInput) {
    await api.post(`${endpoint}/${id}/${direction}`, input);
  },
  async remove(id: string, destinationWalletId?: string) {
    await api.delete(`${endpoint}/${id}`, { params: { destinationWalletId } });
  },
};
