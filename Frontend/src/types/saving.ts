export type SavingStatus = "IN_PROGRESS" | "COMPLETED" | "FULFILLED" | "CANCELLED";

export interface SavingGoalUpdateRequest {
  name: string;
  targetAmount: number;
  targetDate?: string | null;
  color?: string;
  icon?: string;
}

export interface SavingGoalRequest extends SavingGoalUpdateRequest {
  sourceWalletId?: string;
  initialAmount?: number;
}

export interface SavingGoal {
  id: string;
  name: string;
  walletId: string;
  walletName: string;
  targetAmount: number;
  currentAmount: number;
  targetDate: string | null;
  color: string | null;
  icon: string | null;
  status: SavingStatus;
  progressPercentage: number;
  remainingAmount: number;
  daysRemaining: number | null;
  isCompleted: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface SavingDepositRequest {
  walletId: string;
  amount: number;
  note?: string;
}

export type SavingWithdrawRequest = SavingDepositRequest;

export interface SavingFulfillRequest {
  categoryId: string;
  note?: string;
}
