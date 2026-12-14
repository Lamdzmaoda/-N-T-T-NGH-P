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
  monthlyPayment?: number | null;
  nextPaymentDate?: string;
  initialRemainingAmount?: number;
  disburseToWallet?: boolean;
  disbursementWalletId?: string;
  dueDate?: string;
  note?: string;
  bankName?: string;
  bankAccount?: string;
  bankAccountName?: string;
}

export type DebtUpdate = { clearMonthlyPayment?: boolean; clearNextPaymentDate?: boolean } & Partial<Pick<
  DebtInput, "monthlyPayment" | "nextPaymentDate" | "name" | "lenderName" | "principalAmount" | "interestRate" |
  "dueDate" | "note" | "bankName" | "bankAccount" | "bankAccountName"
>>;

export interface Debt extends DebtInput {
  id: string;
  walletId: string;
  remainingAmount: number;
  currentInstallmentRemaining?: number | null;
  status: DebtStatus;
  availableLimit?: number;
  estimatedMonthlyInterest?: number;
}

export interface RepaymentInput {
  principalPaid: number;
  interestPaid: number;
  paymentWalletId: string;
  note?: string;
  paymentMethod?: string;
  repaymentDate?: string;
  installmentDate?: string;
}

interface Repayment extends RepaymentInput {
  id: string;
  totalPaid: number;
  repaymentDate: string;
}

export interface DebtDetail {
  debtLoan: Debt;
  repayments: Repayment[];
  vietQrUrl?: string;
}

const endpoint = "/debtLoan";

export const debtService = {
  async list() {
    const { data } = await api.get<ApiResponse<Debt[]>>(endpoint);
    return data.result ?? [];
  },
  async create(input: DebtInput) {
    await api.post(endpoint, input);
  },
  async detail(id: string) {
    const { data } = await api.get<ApiResponse<DebtDetail>>(`${endpoint}/${id}`);
    if (!data.result) throw new Error("Không có thông tin khoản nợ.");
    return data.result;
  },
  async repay(id: string, input: RepaymentInput) {
    await api.post(`${endpoint}/${id}/repayments`, input);
  },
  async update(id: string, input: DebtUpdate) {
    await api.put(`${endpoint}/${id}`, input);
  },
  async remove(id: string) {
    await api.delete(`${endpoint}/${id}`);
  },
};
