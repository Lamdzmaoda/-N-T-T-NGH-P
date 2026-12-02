import api from "@/lib/axios";
import type { ApiResponse } from "@/types/api";

type DebtType = "TERM_LOAN" | "CREDIT_LINE";
type DebtStatus = "ACTIVE" | "PAID" | "OVERDUE";

export interface DebtInput {
  name: string;
  lenderName: string;
  type: DebtType;
  principalAmount: number;
  interestRate: number;
  initialRemainingAmount?: number;
  disburseToWallet?: boolean;
  dueDate?: string;
  note?: string;
}

export interface Debt extends DebtInput {
  id: string;
  walletId: string;
  remainingAmount: number;
  status: DebtStatus;
}

export interface RepaymentInput {
  principalPaid: number;
  interestPaid: number;
  paymentWalletId: string;
  note?: string;
}

interface Repayment extends RepaymentInput {
  id: string;
  totalPaid: number;
  repaymentDate: string;
}

interface DebtDetail {
  debtLoan: Debt;
  repayments: Repayment[];
}

const endpoint = "/debtLoan";

export const debtService = {
  async list(signal: AbortSignal) {
    const { data } = await api.get<ApiResponse<Debt[]>>(endpoint, { signal });
    return data.result ?? [];
  },
  async create(input: DebtInput) {
    await api.post(endpoint, input);
  },
  async detail(id: string, signal: AbortSignal) {
    const { data } = await api.get<ApiResponse<DebtDetail>>(`${endpoint}/${id}`, { signal });
    if (!data.result) throw new Error("Không có thông tin khoản nợ.");
    return data.result;
  },
  async repay(id: string, input: RepaymentInput) {
    await api.post(`${endpoint}/${id}/repayments`, input);
  },
};
