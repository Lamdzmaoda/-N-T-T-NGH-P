import api from "@/lib/axios";
import type { ApiResponse } from "@/types/api";
import type {
  Receivable,
  ReceivableDetail,
  ReceivableInput,
  ReceivableRepaymentInput,
  ReceivableUpdate,
} from "@/types/debt";

const endpoint = "/debtReceivable";

export const receivableService = {
  async list(): Promise<Receivable[]> {
    const { data } = await api.get<ApiResponse<Receivable[]>>(endpoint);
    return data.result ?? [];
  },

  async create(input: ReceivableInput): Promise<Receivable> {
    const { data } = await api.post<ApiResponse<Receivable>>(endpoint, input);
    return data.result!;
  },

  async detail(id: string): Promise<ReceivableDetail> {
    const { data } = await api.get<ApiResponse<ReceivableDetail>>(`${endpoint}/${id}`);
    if (!data.result) throw new Error("Không có thông tin khoản cho vay.");
    return data.result;
  },

  async collect(id: string, input: ReceivableRepaymentInput): Promise<void> {
    await api.post(`${endpoint}/${id}/repayments`, input);
  },

  async update(id: string, input: ReceivableUpdate): Promise<void> {
    await api.put(`${endpoint}/${id}`, input);
  },

  async remove(id: string): Promise<void> {
    await api.delete(`${endpoint}/${id}`);
  },
};
