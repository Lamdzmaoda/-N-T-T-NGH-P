import api from "@/lib/axios";
import type { ApiResponse } from "@/types/api";
import type {
  SavingDepositRequest,
  SavingGoal,
  SavingGoalRequest,
  SavingGoalUpdateRequest,
  SavingWithdrawRequest,
} from "@/types/saving";

export type {
  SavingDepositRequest,
  SavingGoal,
  SavingGoalRequest,
  SavingGoalUpdateRequest,
  SavingStatus,
  SavingWithdrawRequest,
} from "@/types/saving";

const endpoint = "/savings-goals";

export const savingsService = {
  async list(signal: AbortSignal) {
    const { data } = await api.get<ApiResponse<SavingGoal[]>>(endpoint, { signal });
    return data.result ?? [];
  },
  async create(input: SavingGoalRequest) {
    await api.post(endpoint, input);
  },
  async edit(id: string, input: SavingGoalUpdateRequest) {
    await api.put(`${endpoint}/${id}`, input);
  },
  async transfer(
    id: string,
    direction: "deposit" | "withdraw",
    input: SavingDepositRequest | SavingWithdrawRequest,
  ) {
    await api.post(`${endpoint}/${id}/${direction}`, input);
  },
  async remove(id: string, destinationWalletId?: string) {
    await api.delete(`${endpoint}/${id}`, { params: { destinationWalletId } });
  },
};
