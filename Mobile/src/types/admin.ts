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
  generatedAt?: string;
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

export interface AdminSystemHealth {
  status: string; // UP | WARNING | DOWN
  databaseUp: boolean;
  databaseLatencyMs: number;
  heapUsedMb: number;
  heapMaxMb: number;
  heapUsagePercent: number;
  availableProcessors: number;
  uptimeSeconds: number;
  applicationName?: string;
  activeProfile?: string;
  javaVersion?: string;
  serverTime?: string;
}

export interface AdminUserItem {
  id: string;
  username: string;
  email: string;
  phone?: string | null;
  dob?: string | null;
  full_name?: string | null;
  roles?: { name: string; description?: string }[];
  avatarUrl?: string | null;
  bio?: string | null;
  isActive?: boolean;
  isEmailVerified?: boolean;
  provider?: string;
  create_at?: string;
  update_at?: string;
}

export interface AdminRoleItem {
  name: string;
  description?: string;
  permissions?: { name: string; description?: string }[];
  userCount: number;
  create_at?: string;
  update_at?: string;
}

export interface AdminPermissionItem {
  name: string;
  description?: string;
  roleCount: number;
  create_at?: string;
  update_at?: string;
}

export interface AdminAuditLogItem {
  id: string;
  actorId?: string;
  actorUsername?: string;
  actorEmail?: string;
  action: string;
  targetType?: string;
  targetId?: string;
  targetLabel?: string;
  detail?: string;
  ipAddress?: string;
  userAgent?: string;
  create_at?: string;
}
