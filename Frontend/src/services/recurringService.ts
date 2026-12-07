import api from "@/lib/axios";
import type { ApiResponse } from "@/types/api";
import type { RecurringInput, RecurringTransaction } from "@/types/recurring";
const path = "/recurring-transactions";
export const recurringService = {
  async list() { const { data } = await api.get<ApiResponse<RecurringTransaction[]>>(path); return data.result ?? []; },
  async create(input: RecurringInput) { const { data } = await api.post<ApiResponse<RecurringTransaction>>(path, input); return data.result!; },
  async update(id: string, input: RecurringInput) { const { data } = await api.put<ApiResponse<RecurringTransaction>>(`${path}/${id}`, input); return data.result!; },
  async toggle(id: string) { const { data } = await api.put<ApiResponse<RecurringTransaction>>(`${path}/${id}/toggle`); return data.result!; },
  async skip(id: string) { const { data } = await api.put<ApiResponse<RecurringTransaction>>(`${path}/${id}/skip-next`); return data.result!; },
  async remove(id: string) { await api.delete(`${path}/${id}`); },
};
