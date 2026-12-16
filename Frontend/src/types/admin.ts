export interface AdminDashboardSummary {
  totalUsers: number;
  activeUsers: number;
  lockedUsers: number;
  unverifiedUsers: number;
  newUsersThisMonth: number;
  totalWallets: number;
  activeWallets: number;
  totalWalletBalance: number;
  totalTransactions: number;
  transactionsThisMonth: number;
  incomeThisMonth: number;
  expenseThisMonth: number;
  defaultCategories: number;
  activeDefaultCategories: number;
  totalGroups: number;
  generatedAt: string;
}

export interface AdminRegistrationPoint {
  year: number;
  month: number;
  period: string;
  total: number;
}

export interface AdminTransactionPoint {
  year: number;
  month: number;
  period: string;
  income: number;
  expense: number;
  transactionCount: number;
  netAmount: number;
}

export interface AdminTopCategory {
  categoryId: string;
  categoryName: string;
  categoryType: "EXPENSE" | "INCOME" | null;
  amount: number;
  transactionCount: number;
}

export interface AdminSystemHealth {
  status: "UP" | "WARNING" | "DOWN" | string;
  databaseUp: boolean;
  databaseLatencyMs: number;
  heapUsedMb: number;
  heapMaxMb: number;
  heapUsagePercent: number;
  availableProcessors: number;
  uptimeSeconds: number;
  applicationName: string;
  activeProfile: string;
  javaVersion: string;
  serverTime: string;
}