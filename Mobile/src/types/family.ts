export const categories = ["FOOD", "HOUSING", "TRANSPORT", "UTILITIES"] as const;
export type FamilyCategory = (typeof categories)[number];
export const labels: Record<FamilyCategory, string> = {
  FOOD: "Ăn uống",
  HOUSING: "Nhà ở",
  TRANSPORT: "Đi lại",
  UTILITIES: "Điện, nước và tiện ích",
};

export interface FamilyTarget {
  groupId: string;
  familyCategory: FamilyCategory;
}

export interface FamilyShare {
  archived?: boolean;
  shared: boolean;
  shareId?: string | null;
  familyCategory?: FamilyCategory | null;
  sharedAt?: string | null;
}

export interface FamilyExpense {
  archived?: boolean;
  shareId: string;
  memberId: string;
  displayName: string;
  familyCategory: FamilyCategory;
  amount: number;
  spentOn: string;
}

export interface BudgetIdentity {
  budgetId: string;
  version: number;
}

export interface FamilyBudget {
  familyCategory: FamilyCategory;
  month: string;
  amount?: number | null;
  budgetId?: string | null;
  version?: number | null;
  spent: number;
  remaining?: number | null;
  status: "UNSET" | "NORMAL" | "WARNING" | "REACHED" | "EXCEEDED";
}

export interface FamilySummary {
  month: string;
  canManageBudget: boolean;
  totalSpent: number;
  totalBudget: number;
  remaining?: number | null;
  unbudgetedSpent: number;
  categories: FamilyBudget[];
  members: { archived?: boolean; memberId: string; displayName: string; spent: number }[];
}
