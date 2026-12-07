export type SavingStatus = "IN_PROGRESS" | "COMPLETED" | "FULFILLED" | "CANCELLED";

export interface SavingGoal {
  id: string;
  name: string;
  walletId: string;
  walletName: string;
  targetAmount: number;
  currentAmount: number;
  targetDate?: string;
  color?: string;
  icon?: string;
  status: SavingStatus;
  progressPercentage: number;
  remainingAmount: number;
  daysRemaining: number | null;
  isCompleted: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface SavingGoalRequest {
  name: string;
  targetAmount: number;
  targetDate?: string;
  color?: string;
  icon?: string;
  sourceWalletId?: string;
  initialAmount?: number;
}

export interface SavingGoalUpdateRequest {
  name: string;
  targetAmount: number;
  targetDate?: string | null;
  color?: string;
  icon?: string;
}

export interface SavingDepositRequest {
  walletId: string;
  amount: number;
  note?: string;
}

export interface SavingWithdrawRequest {
  walletId: string;
  amount: number;
  note?: string;
}

export interface SavingFulfillRequest {
  categoryId: string;
  note?: string;
}
