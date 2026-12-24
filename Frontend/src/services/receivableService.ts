import api from "@/lib/axios";
import type { ApiResponse } from "@/types/api";

export interface Receivable {
  id: string; name: string; borrowerName: string; principalAmount: number; remainingAmount: number;
  status: "ACTIVE" | "OVERDUE" | "PAID"; lentDate?: string; dueDate?: string; note?: string;
}
export interface ReceivableDetail {
  receivable: Receivable;
  repayments: { id: string; amountReceived: number; walletName: string; receivedDate: string; note?: string }[];
}
export interface ReceivableInput {
  name: string; borrowerName: string; principalAmount: number; sourceWalletId: string; lentDate?: string; dueDate?: string; note?: string;
}
export interface ReceivableUpdate { name: string; borrowerName: string; dueDate?: string; note?: string }
export interface ReceivableRepaymentInput { amount: number; walletId: string; receivedDate?: string; note?: string }
const endpoint = "/debtReceivable";
export const receivableService = {
  async list() { const { data } = await api.get<ApiResponse<Receivable[]>>(endpoint); return data.result ?? []; },
  async detail(id: string) { const { data } = await api.get<ApiResponse<ReceivableDetail>>(`${endpoint}/${id}`); if (!data.result) throw new Error("Không có thông tin khoản cho vay."); return data.result; },
  async create(input: ReceivableInput) { await api.post(endpoint, input); },
  async update(id: string, input: ReceivableUpdate) { await api.put(`${endpoint}/${id}`, input); },
  async repay(id: string, input: ReceivableRepaymentInput) { await api.post(`${endpoint}/${id}/repayments`, input); },
  async remove(id: string) { await api.delete(`${endpoint}/${id}`); },
};
