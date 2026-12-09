
import type { AiMessageItem, AiQuotaResponse, AiSessionItem } from "./ai";
import type { CashFlowResponse, CategoryExpenseResponse, DashboardSummaryResponse } from "./analytics";
import type { BudgetProgressResponse, BudgetRequest } from "./budget";
import type { Category, CategoryRequest } from "./category";
import type { ExpenseGroup, ExpenseGroupInvitation, ExpenseGroupMember, GroupBalancesResponse, GroupExpense, GroupExpenseInput, GroupMemberPaymentInfoInput, GroupReviewDecision, GroupSettlement, GroupSettlementInput, GroupSettlementStatus } from "./group";
import type { NotificationResponse } from "./notification";
import type { SavingDepositRequest, SavingFulfillRequest, SavingGoal, SavingGoalRequest, SavingGoalUpdateRequest, SavingWithdrawRequest } from "./saving";
import type { Transaction, TransactionFilterParams, TransactionRequest, TransactionUpdateRequest, TransferRequest, TransferUpdateRequest } from "./transaction";
import type { AdminUserFilterParams, PageResponse, SignUpRequest, User, UserUpdateRequest } from "./User";
import type { TotalBalanceResponse, Wallet, WalletCreationRequest, WalletUpdateRequest } from "./wallet";

export interface AuthState {
  token: string | null;
  user: User | null;
  loading: boolean;

  setAccessToken: (accessToken: string) => void;
  clearState: () => void

  signUp: (
    data: SignUpRequest
  ) => Promise<void>;

  signIn: (
    username: string,
    password: string,
  ) => Promise<void>;

  signOut: () => Promise<void>;
  fetchMe: () => Promise<void>;
  refresh: () => Promise<void>;
  loginWithGoogle: (code: string) => Promise<void>;
  verifyOtp: (email: string, otp: string) => Promise<void>;
  resendOtp: (email: string) => Promise<void>;
  uploadAvatar: (file: File) => Promise<void>;
  updateProfile: (data: UserUpdateRequest) => Promise<void>;
}
export interface AdminUserState {
  userPage: PageResponse<User> | null;
  loading: boolean;
  filters: AdminUserFilterParams;
  // Actions
  setFilters: (newFilters: Partial<AdminUserFilterParams>) => void;
  resetFilters: () => void;
  fetchUsers: (pageOverride?: number) => Promise<void>;
  toggleUserStatus: (userId: string) => Promise<void>;
}
/**
 * Interface định nghĩa State & Actions cho WalletStore (Quản lý ví và số dư)
 */
export interface WalletState {
  wallets: Wallet[];
  totalBalance: TotalBalanceResponse | null;
  loading: boolean;
  submitting: boolean;
  fetchTotalBalance: () => Promise<void>;
  fetchMyWallets: () => Promise<void>;
  createWallet: (data: WalletCreationRequest) => Promise<boolean>;
  updateWallet: (id: string, data: WalletUpdateRequest) => Promise<boolean>;
  deleteWallet: (id: string) => Promise<boolean>;
  toggleIncludeInTotal: (wallet: Wallet) => Promise<boolean>;
}
/**
 * Interface định nghĩa State & Actions cho TransactionStore (Quản lý giao dịch)
 */
export interface TransactionState {
  recentTransactions: Transaction[];
  transactionPage: PageResponse<Transaction> | null;
  trashTransactions: Transaction[];
  filters: TransactionFilterParams;
  loading: boolean;
  submitting: boolean;
  exporting: boolean;
  setFilters: (newFilters: Partial<TransactionFilterParams>) => void;
  resetFilters: () => void;
  fetchRecentTransactions: () => Promise<void>;
  fetchTransactions: (pageOverride?: number) => Promise<void>;
  createTransaction: (data: TransactionRequest) => Promise<boolean>;
  transferMoney: (data: TransferRequest) => Promise<boolean>;
  updateTransaction: (id: string, data: TransactionUpdateRequest) => Promise<boolean>;
  updateTransfer: (id: string, data: TransferUpdateRequest) => Promise<boolean>;
  deleteTransaction: (id: string) => Promise<boolean>;
  fetchTrashTransactions: () => Promise<void>;
  restoreTransaction: (id: string) => Promise<boolean>;
  permanentDeleteTransaction: (id: string) => Promise<boolean>;
  exportExcel: () => Promise<void>;
}
export interface CategoryState {
  categories: Category[];
  loading: boolean;
  submitting: boolean;
  fetchAllCategories: (force?: boolean) => Promise<void>;
  createCategory: (data: CategoryRequest) => Promise<boolean>;
  updateCategory: (id: string, data: CategoryRequest) => Promise<boolean>;
  deleteCategory: (id: string) => Promise<boolean>;
}

export interface SavingsState {
  ownerId?: string;
  savings: SavingGoal[];
  error?: string;
  loading: boolean;
  submitting: boolean;
  fetchAllGoals: (signal?: AbortSignal) => Promise<void>;
  fetchGoalById: (id: string) => Promise<SavingGoal | undefined>;
  createGoal: (data: SavingGoalRequest) => Promise<boolean>;
  updateGoal: (id: string, data: SavingGoalUpdateRequest) => Promise<boolean>;
  depositGoal: (id: string, data: SavingDepositRequest) => Promise<boolean>;
  withdrawGoal: (id: string, data: SavingWithdrawRequest) => Promise<boolean>;
  fulfillGoal: (id: string, data: SavingFulfillRequest) => Promise<boolean>;
  deleteGoal: (id: string, destinationWalletId?: string) => Promise<boolean>;
}

export interface AnalyticsState {
  summary: DashboardSummaryResponse | null;
  cashFlow: CashFlowResponse[];
  categoryExpenses: CategoryExpenseResponse[];
  loading: boolean;
  isCashFlowLoading: boolean;
  isCategoryExpensesLoading: boolean;
  fetchDashboardSummary: (month?: number, year?: number) => Promise<void>;
  fetchCashFlow: (year?: number) => Promise<void>;
  fetchCategoryExpenses: (day?: number, month?: number, year?: number) => Promise<void>;
}

export interface BudgetState {
  budgets: BudgetProgressResponse[];
  loading: boolean;
  fetchBudgetProgress: (month?: number, year?: number) => Promise<void>;
  createBudget: (data: BudgetRequest) => Promise<boolean>;
  deleteBudget: (id: string) => Promise<void>;
}

export interface NotificationState {
  notifications: NotificationResponse[];
  unreadCount: number;
  loading: boolean;
  fetchNotifications: () => Promise<void>;
  markAsRead: (id: string) => Promise<void>;
  markAllAsRead: () => Promise<void>;
  addRealtimeNotification: (notification: NotificationResponse) => void;
}
export interface AiState {
  sessions: AiSessionItem[];
  activeSessionId: string | null;
  messages: AiMessageItem[];
  quota: AiQuotaResponse | null;
  loadingSessions: boolean;
  loadingHistory: boolean;
  isStreaming: boolean;
  isScanning: boolean;
  initialized: boolean;
  initAi: (force?: boolean) => Promise<void>;
  fetchQuota: () => Promise<void>;
  selectSession: (sessionId: string) => Promise<void>;
  createSession: () => Promise<void>;
  renameSession: (sessionId: string, title: string) => Promise<void>;
  deleteSession: (sessionId: string) => Promise<void>;
  sendMessageStream: (text: string) => Promise<void>;
  scanReceipt: (file: File) => Promise<void>;
  dismissDraft: (index: number) => void;
  abortStream: () => void;
}
export interface GroupState {
  groups: ExpenseGroup[];
  selectedGroup: ExpenseGroup | null;
  balances: GroupBalancesResponse | null;
  expenses: GroupExpense[];
  settlements: GroupSettlement[];
  pendingRequests: ExpenseGroupMember[];
  latestInvitation: ExpenseGroupInvitation | null;
  loadingGroups: boolean;
  loadingDetail: boolean;
  submitting: boolean;
  fetchGroups: () => Promise<void>;
  selectGroup: (groupId: string) => Promise<void>;
  createGroup: (name: string) => Promise<boolean>;
  createInvitation: (groupId: string) => Promise<void>;
  revokeInvitation: (groupId: string) => Promise<void>;
  requestJoin: (token: string) => Promise<boolean>;
  reviewJoinRequest: (groupId: string, requestId: string, decision: GroupReviewDecision) => Promise<void>;
  updatePaymentInfo: (groupId: string, data: GroupMemberPaymentInfoInput) => Promise<boolean>;
  leaveGroup: (groupId: string) => Promise<boolean>;
  removeMember: (groupId: string, memberId: string) => Promise<void>;
  createExpense: (groupId: string, data: GroupExpenseInput) => Promise<boolean>;
  voidExpense: (groupId: string, expenseId: string) => Promise<void>;
  createSettlement: (groupId: string, data: GroupSettlementInput) => Promise<boolean>;
  reviewSettlement: (
    groupId: string,
    settlementId: string,
    status: GroupSettlementStatus,
    toWalletId?: string
  ) => Promise<boolean>;
}
