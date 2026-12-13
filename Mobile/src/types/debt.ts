export type DebtType = "TERM_LOAN" | "CREDIT_LINE";
export type DebtStatus = "ACTIVE" | "PAID" | "OVERDUE";

export interface DebtInput {
  name: string;
  lenderName: string;
  type: DebtType;
  principalAmount: number;
  interestRate: number;
  initialRemainingAmount?: number;
  disburseToWallet?: boolean;
  disbursementWalletId?: string;
  dueDate?: string;
  note?: string;
  bankName?: string;
  bankAccount?: string;
  bankAccountName?: string;
}

export type DebtUpdate = Partial<
  Pick<
    DebtInput,
    | "name"
    | "lenderName"
    | "principalAmount"
    | "interestRate"
    | "dueDate"
    | "note"
    | "bankName"
    | "bankAccount"
    | "bankAccountName"
  >
>;

export interface Debt extends DebtInput {
  id: string;
  walletId?: string;
  remainingAmount: number;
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
}

export interface Repayment extends RepaymentInput {
  id: string;
  totalPaid: number;
  repaymentDate: string;
}

export interface DebtDetail {
  debtLoan: Debt;
  repayments: Repayment[];
  vietQrUrl?: string;
}

export type ReceivableStatus = "ACTIVE" | "PAID" | "OVERDUE";

export interface ReceivableInput {
  name: string;
  borrowerName: string;
  principalAmount: number;
  sourceWalletId: string;
  dueDate?: string;
  note?: string;
}

export interface ReceivableUpdate {
  name?: string;
  borrowerName?: string;
  dueDate?: string;
  note?: string;
}

export interface Receivable {
  id: string;
  name: string;
  borrowerName: string;
  principalAmount: number;
  remainingAmount: number;
  status: ReceivableStatus;
  dueDate?: string;
  note?: string;
  overdue?: boolean;
  createdAt?: string;
}

export interface ReceivableRepaymentInput {
  amount: number;
  walletId: string;
  receivedDate?: string;
  note?: string;
}

export interface ReceivableRepayment {
  id: string;
  amount: number;
  walletId?: string;
  walletName?: string;
  receivedDate: string;
  note?: string;
}

export interface ReceivableDetail {
  receivable: Receivable;
  repayments: ReceivableRepayment[];
}
