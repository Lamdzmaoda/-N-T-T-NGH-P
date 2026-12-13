import api from "@/lib/axios";
import type { ApiResponse } from "@/types/api";
import type { RecurringInput, RecurringTransaction } from "@/types/recurring";

const path = "/recurring-transactions";

export const recurringService = {
  async list(): Promise<RecurringTransaction[]> {
    const { data } = await api.get<ApiResponse<RecurringTransaction[]>>(path);
    return data.result ?? [];
  },

  async create(input: RecurringInput): Promise<RecurringTransaction> {
    const { data } = await api.post<ApiResponse<RecurringTransaction>>(path, input);
    return data.result!;
  },

  async update(id: string, input: RecurringInput): Promise<RecurringTransaction> {
    const { data } = await api.put<ApiResponse<RecurringTransaction>>(`${path}/${id}`, input);
    return data.result!;
  },

  async toggle(id: string): Promise<RecurringTransaction> {
    const { data } = await api.put<ApiResponse<RecurringTransaction>>(`${path}/${id}/toggle`);
    return data.result!;
  },

  async skip(id: string): Promise<RecurringTransaction> {
    const { data } = await api.put<ApiResponse<RecurringTransaction>>(`${path}/${id}/skip-next`);
    return data.result!;
  },

  async remove(id: string): Promise<void> {
    await api.delete(`${path}/${id}`);
  },
};
