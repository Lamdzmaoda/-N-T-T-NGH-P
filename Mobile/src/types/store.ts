
import type { CashFlowResponse, CategoryExpenseResponse, DashboardSummaryResponse } from "./analytics";
import type { BudgetProgressResponse, BudgetRequest } from "./budget";
import type { Category, CategoryRequest } from "./category";
import type {
  ExpenseGroup,
  ExpenseGroupInvitation,
  ExpenseGroupMember,
  ExpenseGroupType,
  GroupBalancesResponse,
  GroupExpense,
  GroupExpenseInput,
  GroupMemberPaymentInfoInput,
  GroupMessage,
  GroupReviewDecision,
  GroupSettlement,
  GroupSettlementInput,
  GroupSettlementStatus,
  ReceivedGroupInvitation,
} from "./group";
import type { FriendRequestItem, FriendSummary, UserSearchResult } from "./social";
import type { NotificationResponse } from "./notification";
import type {
  SavingDepositRequest,
  SavingFulfillRequest,
  SavingGoalRequest,
  SavingGoalResponse,
  SavingGoalUpdateRequest,
  SavingWithdrawRequest,
} from "./saving";
import type { Transaction, TransactionFilterParams, TransactionRequest, TransactionUpdateRequest, TransferRequest, TransferUpdateRequest } from "./transaction";
import type { AdminUserFilterParams, AvatarUpload, PageResponse, User, UserUpdateRequest } from "./User";
import type { TotalBalanceResponse, Wallet, WalletCreationRequest, WalletUpdateRequest } from "./wallet";

export interface AuthState {
  token: string | null;
  user: User | null;
  loading: boolean;
  bootstrapped: boolean;

  setAccessToken: (accessToken: string) => void;
  clearState: () => void;

  signUp: (
    username: string,
    password: string,
    email: string,
    phone: string,
    full_name: string,
  ) => Promise<void>;

  signIn: (username: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  fetchMe: () => Promise<void>;
  bootstrap: () => Promise<void>;
  loginWithGoogle: (code: string, redirectUri?: string) => Promise<void>;
  loginWithFacebook: (params: {
    accessToken?: string;
    code?: string;
    redirectUri?: string;
  }) => Promise<void>;
  verifyOtp: (email: string, otp: string) => Promise<void>;
  resendOtp: (email: string) => Promise<void>;
  uploadAvatar: (asset: AvatarUpload) => Promise<void>;
  updateProfile: (data: UserUpdateRequest) => Promise<void>;
  changeUsername: (username: string) => Promise<boolean>;
  changeCurrency: (currency: string) => Promise<boolean>;
  sendChangeEmailOtp: (email: string) => Promise<boolean>;
  verifyChangeEmail: (email: string, otp: string) => Promise<boolean>;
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
  submitting: boolean;
  fetchBudgetProgress: (month?: number, year?: number) => Promise<void>;
  createBudget: (data: BudgetRequest) => Promise<boolean>;
  updateBudget: (id: string, data: BudgetRequest) => Promise<boolean>;
  deleteBudget: (id: string, month?: number, year?: number) => Promise<boolean>;
}

/** Thông báo realtime mới nhất — dùng để bật banner nhỏ tự thu sau vài giây. */
export interface RealtimeNotification {
  notification: NotificationResponse;
  /** Tăng dần mỗi lần nhận, giúp banner phát lại khi trùng nội dung. */
  seq: number;
}

export interface NotificationState {
  notifications: NotificationResponse[];
  unreadCount: number;
  loading: boolean;
  latestRealtime: RealtimeNotification | null;
  fetchNotifications: () => Promise<void>;
  markAsRead: (id: string) => Promise<void>;
  markAllAsRead: () => Promise<void>;
  addRealtimeNotification: (notification: NotificationResponse) => void;
}

export interface SavingGoalState {
  goals: SavingGoalResponse[];
  loading: boolean;
  submitting: boolean;
  fetchGoals: () => Promise<void>;
  createGoal: (data: SavingGoalRequest) => Promise<boolean>;
  updateGoal: (id: string, data: SavingGoalUpdateRequest) => Promise<boolean>;
  depositMoney: (id: string, data: SavingDepositRequest) => Promise<boolean>;
  withdrawMoney: (id: string, data: SavingWithdrawRequest) => Promise<boolean>;
  fulfillGoal: (id: string, data: SavingFulfillRequest) => Promise<boolean>;
  deleteGoal: (id: string, destinationWalletId?: string) => Promise<boolean>;
}

export interface GroupState {
  groups: ExpenseGroup[];
  selectedGroup: ExpenseGroup | null;
  balances: GroupBalancesResponse | null;
  expenses: GroupExpense[];
  settlements: GroupSettlement[];
  pendingRequests: ExpenseGroupMember[];
  latestInvitation: ExpenseGroupInvitation | null;
  messages: GroupMessage[];
  receivedInvitations: ReceivedGroupInvitation[];
  sendingMessage: boolean;
  hasMoreMessages: boolean;
  loadingMoreMessages: boolean;
  loadingGroups: boolean;
  loadingDetail: boolean;
  submitting: boolean;
  fetchGroups: () => Promise<void>;
  selectGroup: (groupId: string) => Promise<void>;
  createGroup: (name: string, groupType?: ExpenseGroupType) => Promise<boolean>;
  renameGroup: (groupId: string, name: string) => Promise<boolean>;
  deleteGroup: (groupId: string) => Promise<boolean>;
  createInvitation: (groupId: string) => Promise<void>;
  revokeInvitation: (groupId: string) => Promise<void>;
  requestJoin: (token: string) => Promise<boolean>;
  reviewJoinRequest: (
    groupId: string,
    requestId: string,
    decision: GroupReviewDecision
  ) => Promise<void>;
  inviteFriend: (groupId: string, friendUserId: string) => Promise<boolean>;
  fetchReceivedInvitations: () => Promise<void>;
  respondToInvitation: (invitationId: string, decision: GroupReviewDecision) => Promise<void>;
  sendMessage: (
    groupId: string,
    content: string,
    file?: { uri: string; name: string; type: string } | null
  ) => Promise<boolean>;
  loadMoreMessages: (groupId: string) => Promise<void>;
  appendRealtimeMessage: (msg: GroupMessage) => void;
  refreshGroupLedgerSilently: (groupId: string) => Promise<void>;
  updatePaymentInfo: (
    groupId: string,
    data: GroupMemberPaymentInfoInput
  ) => Promise<boolean>;
  leaveGroup: (groupId: string) => Promise<boolean>;
  removeMember: (groupId: string, memberId: string) => Promise<void>;
  createExpense: (groupId: string, data: GroupExpenseInput) => Promise<boolean>;
  voidExpense: (groupId: string, expenseId: string) => Promise<void>;
  createSettlement: (
    groupId: string,
    data: GroupSettlementInput
  ) => Promise<boolean>;
  reviewSettlement: (
    groupId: string,
    settlementId: string,
    status: GroupSettlementStatus,
    toWalletId?: string
  ) => Promise<boolean>;
}

export interface FriendState {
  friends: FriendSummary[];
  incomingRequests: FriendRequestItem[];
  outgoingRequests: FriendRequestItem[];
  searchResults: UserSearchResult[];
  loading: boolean;
  searching: boolean;
  submitting: boolean;
  fetchAll: () => Promise<void>;
  searchUsers: (keyword: string) => Promise<void>;
  sendRequest: (targetUserId: string) => Promise<void>;
  acceptRequest: (requestId: string) => Promise<void>;
  rejectRequest: (requestId: string) => Promise<void>;
  cancelSentRequest: (requestId: string) => Promise<void>;
  unfriend: (friendUserId: string) => Promise<void>;
}