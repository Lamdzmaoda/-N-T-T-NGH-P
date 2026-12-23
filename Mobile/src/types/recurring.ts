import type { TransactionType } from "./transaction";

export type RecurringFrequency =
  | "DAILY"
  | "WEEKLY"
  | "BIWEEKLY"
  | "MONTHLY"
  | "QUARTERLY"
  | "YEARLY";

export interface RecurringInput {
  walletId: string;
  categoryId?: string;
  destinationWalletId?: string;
  amount: number;
  type: TransactionType;
  frequency: RecurringFrequency;
  startDate?: string;
  endDate?: string;
  reminderDaysBefore?: number;
  note?: string;
}

export interface RecurringTransaction extends RecurringInput {
  id: string;
  walletName: string;
  destinationWalletName?: string;
  categoryName?: string;
  nextRunDate: string;
  lastRunDate?: string;
  isActive: boolean;
}
