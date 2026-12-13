import api from "@/lib/axios";
import type { ApiResponse } from "@/types/api";
import type {
  Debt,
  DebtDetail,
  DebtInput,
  DebtUpdate,
  RepaymentInput,
} from "@/types/debt";

const endpoint = "/debtLoan";

export const debtService = {
  async list(): Promise<Debt[]> {
    const { data } = await api.get<ApiResponse<Debt[]>>(endpoint);
    return data.result ?? [];
  },

  async create(input: DebtInput): Promise<Debt> {
    const { data } = await api.post<ApiResponse<Debt>>(endpoint, input);
    return data.result!;
  },

  async detail(id: string): Promise<DebtDetail> {
    const { data } = await api.get<ApiResponse<DebtDetail>>(`${endpoint}/${id}`);
    if (!data.result) throw new Error("Không có thông tin khoản nợ.");
    return data.result;
  },

  async repay(id: string, input: RepaymentInput): Promise<void> {
    await api.post(`${endpoint}/${id}/repayments`, input);
  },

  async update(id: string, input: DebtUpdate): Promise<void> {
    await api.put(`${endpoint}/${id}`, input);
  },

  async remove(id: string): Promise<void> {
    await api.delete(`${endpoint}/${id}`);
  },
};
