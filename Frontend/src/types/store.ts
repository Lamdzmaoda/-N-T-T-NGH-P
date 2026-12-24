
import type { TransactionDraftDto, AiMessageItem, AiQuotaResponse, AiSessionItem } from "./ai";
import type { CashFlowResponse, CategoryExpenseResponse, DashboardSummaryResponse } from "./analytics";
import type { BudgetProgressResponse, BudgetRequest } from "./budget";
import type { Category, CategoryRequest } from "./category";
import type { ExpenseGroupPageResponse } from "./group";
import type { ExpenseGroup, ExpenseGroupInvitation, ExpenseGroupMember, GroupBalancesResponse, GroupExpense, GroupExpenseInput, GroupMemberPaymentInfoInput, GroupMessage, GroupReviewDecision, GroupSettlement, GroupSettlementInput, GroupSettlementStatus, ReceivedGroupInvitation } from "./group";
import type { NotificationResponse } from "./notification";
import type { SavingDepositRequest, SavingFulfillRequest, SavingGoal, SavingGoalRequest, SavingGoalUpdateRequest, SavingWithdrawRequest } from "./saving";
import type { FriendRequestItem, FriendSummary, UserSearchResult } from "./social";
import type { Transaction, TransactionFilterParams, TransactionRequest, TransactionUpdateRequest, TransferRequest, TransferUpdateRequest } from "./transaction";
import type { AdminRoleOption, AdminUserFilterParams, PageResponse, SignUpRequest, User, UserUpdateRequest } from "./User";
import type {
  PermissionCreateRequest,
  PermissionItem,
  RoleCreateRequest,
  RoleDetail,
  RoleUpdateRequest,
} from "./rbac";
import type {
  AuditFilterOptions,
  AuditFilterParams,
  AuditLogItem,
} from "./audit";
import type { BlogPost, BlogPostFilterParams, BlogPostRequest } from "./blog";
import type { ContactFilterParams, ContactMessage, ContactUpdateRequest } from "./contact";
import type { TotalBalanceResponse, Wallet, WalletCreationRequest, WalletUpdateRequest } from "./wallet";
import type {
  AdminDashboardSummary,
  AdminRegistrationPoint,
  AdminSystemHealth,
  AdminTopCategory,
  AdminTransactionPoint,
} from "@/types/admin";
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
/**
 * Interface định nghĩa State & Actions cho WalletStore (Quản lý ví và số dư)
 */
export interface AdminUserState {
  userPage: PageResponse<User> | null;
  roleOptions: AdminRoleOption[];
  loading: boolean;
  submitting: boolean;
  filters: AdminUserFilterParams;
  setFilters: (newFilters: Partial<AdminUserFilterParams>) => void;
  resetFilters: () => void;
  fetchUsers: (pageOverride?: number) => Promise<void>;
  fetchRoleOptions: () => Promise<void>;
  setUserStatus: (userId: string, active: boolean) => Promise<void>;
  resetUserPassword: (userId: string) => Promise<void>;
}
export interface RbacState {
  roles: RoleDetail[];
  permissions: PermissionItem[];
  loading: boolean;
  submitting: boolean;
  fetchAll: () => Promise<void>;
  createRole: (payload: RoleCreateRequest) => Promise<void>;
  updateRole: (roleName: string, payload: RoleUpdateRequest) => Promise<void>;
  deleteRole: (roleName: string) => Promise<void>;
  createPermission: (payload: PermissionCreateRequest) => Promise<void>;
  deletePermission: (permissionName: string) => Promise<void>;
}
export interface AuditLogState {
  logPage: PageResponse<AuditLogItem> | null;
  filterOptions: AuditFilterOptions;
  loading: boolean;
  filters: AuditFilterParams;
  setFilters: (newFilters: Partial<AuditFilterParams>) => void;
  resetFilters: () => void;
  fetchLogs: (pageOverride?: number) => Promise<void>;
  fetchFilterOptions: () => Promise<void>;
}
export interface BlogAdminState {
  postPage: PageResponse<BlogPost> | null;
  loading: boolean;
  submitting: boolean;
  filters: BlogPostFilterParams;
  setFilters: (newFilters: Partial<BlogPostFilterParams>) => void;
  resetFilters: () => void;
  fetchPosts: (pageOverride?: number) => Promise<void>;
  createPost: (payload: BlogPostRequest) => Promise<void>;
  updatePost: (id: string, payload: BlogPostRequest) => Promise<void>;
  updateStatus: (id: string, status: "DRAFT" | "PUBLISHED") => Promise<void>;
  deletePost: (id: string) => Promise<void>;
}
export interface ContactAdminState {
  contactPage: PageResponse<ContactMessage> | null;
  loading: boolean;
  submitting: boolean;
  filters: ContactFilterParams;
  setFilters: (newFilters: Partial<ContactFilterParams>) => void;
  resetFilters: () => void;
  fetchContacts: (pageOverride?: number) => Promise<void>;
  updateContact: (id: string, payload: ContactUpdateRequest) => Promise<ContactMessage>;
  deleteContact: (id: string) => Promise<void>;
}
export interface WalletState {
  walletsLoaded: boolean;
  linkedWalletIds?: Set<string>;
  wallets: Wallet[];
  togglingIds: ReadonlySet<string>;
  loadLinkedWalletIds: (signal: AbortSignal) => Promise<Set<string>>;
  loadTransactionWallets: (signal: AbortSignal) => Promise<Wallet[]>;
  totalBalance: TotalBalanceResponse | null;
  loading: boolean;
  submitting: boolean;
  fetchTotalBalance: () => Promise<void>;
  fetchMyWallets: () => Promise<void>;
  loadWalletOptions: (signal?: AbortSignal) => Promise<Wallet[]>;
  createWallet: (data: WalletCreationRequest) => Promise<boolean>;
  updateWallet: (id: string, data: WalletUpdateRequest) => Promise<boolean>;
  deleteWallet: (id: string) => Promise<boolean>;
  toggleIncludeInTotal: (wallet: Wallet) => Promise<boolean>;
}
/**
 * Interface định nghĩa State & Actions cho TransactionStore (Quản lý giao dịch)
 */
export interface TransactionState {
  listKey?: string;
  summaryResult?: {
    ownerId: string;
    month: number;
    year: number;
    data?: import("./analytics").DashboardSummaryResponse;
    error?: boolean;
  };
  calendarResult?: {
    key: string;
    revision: unknown;
    data?: import("./financialCalendar").FinancialCalendar;
    error?: string;
  };
  dayResult?: {
    day: import("./financialCalendar").CalendarDay;
    page: number;
    retry: number;
    data?: PageResponse<Transaction>;
    error?: string;
  };
  fetchSummary: (ownerId: string, month: number, year: number, signal: AbortSignal) => Promise<void>;
  fetchCalendar: (month: string, key: string, revision: unknown, signal: AbortSignal) => Promise<void>;
  fetchDay: (day: import("./financialCalendar").CalendarDay, page: number, size: number, retry: number, signal: AbortSignal) => Promise<void>;
  uploadInvoice: (file: File) => Promise<string>;
  loadFamilies: () => Promise<import("./group").ExpenseGroup[]>;
  sharingStatus: (groupId: string, tx: string) => Promise<import("./family").FamilyShare>;
  shareExpense: (tx: string, target: import("./family").FamilyTarget) => Promise<void>;
  withdrawShare: (groupId: string, tx: string) => Promise<void>;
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
  createTransaction: (data: TransactionRequest, sharing?: import("./family").FamilyTarget) => Promise<boolean>;
  transferMoney: (data: TransferRequest) => Promise<boolean>;
  updateTransaction: (id: string, data: TransactionUpdateRequest) => Promise<boolean>;
  updateTransfer: (id: string, data: TransferUpdateRequest) => Promise<boolean>;
  deleteTransaction: (id: string) => Promise<boolean>;
  fetchTrashTransactions: () => Promise<void>;
  restoreTransaction: (id: string) => Promise<boolean>;
  permanentDeleteTransaction: (id: string) => Promise<boolean>;
  exportExcel: () => Promise<void>;
}
export interface CategoryListFilters {
  activeTab: "ALL" | Category["type"] | "PERSONAL" | "SYSTEM";
  keyword: string;
  pageSize: number;
}

export interface CategoryState {
  categoriesLoaded: boolean;
  listFilters: CategoryListFilters;
  currentPage: number;
  setListFilters: (changes: Partial<CategoryListFilters>) => void;
  setCurrentPage: (page: number) => void;
  resetList: () => void;
  categories: Category[];
  loading: boolean;
  submitting: boolean;
  fetchAllCategories: (force?: boolean) => Promise<void>;
  loadCategoryOptions: (signal?: AbortSignal) => Promise<Category[]>;
  createCategory: (data: CategoryRequest) => Promise<boolean>;
  updateCategory: (id: string, data: CategoryRequest) => Promise<boolean>;
  deleteCategory: (id: string) => Promise<boolean>;
}

export interface SavingsState {
  goalsLoaded: boolean;
  assetUpdates: Record<string, "updating" | "checking" | "failed" | undefined>;
  updateGoalAsset: (walletId: string, toggle: boolean) => Promise<void>;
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
  cashFlowYear?: number;
  cashFlowError?: string;
  categoryExpenses: CategoryExpenseResponse[];
  loading: boolean;
  isCashFlowLoading: boolean;
  isCategoryExpensesLoading: boolean;
  fetchDashboardSummary: (month?: number, year?: number) => Promise<void>;
  fetchCashFlow: (year?: number) => Promise<void>;
  fetchCategoryExpenses: (day?: number, month?: number, year?: number) => Promise<void>;
}

export interface BudgetState {
  // The dashboard receives current-month WebSocket updates independently.
  periodCache: Record<string, BudgetProgressResponse[]>;
  periodView: {
    period: string;
    result: { budgets: BudgetProgressResponse[]; error: string | null } | null;
  } | null;
  loadPeriod: (period: string) => Promise<void>;
  clearPeriod: () => void;
  submitting: boolean;
  updateBudget: (id: string, data: BudgetRequest) => Promise<boolean>;
  budgets: BudgetProgressResponse[];
  loading: boolean;
  fetchBudgetProgress: (month?: number, year?: number) => Promise<void>;
  createBudget: (data: BudgetRequest) => Promise<boolean>;
  deleteBudget: (id: string) => Promise<boolean>;
}

export interface NotificationState {
  notifications: NotificationResponse[];
  unreadCount: number;
  loading: boolean;
  fetchNotifications: () => Promise<void>;
  deleteNotification: (id: string) => Promise<void>;
  markAsRead: (id: string) => Promise<void>;
  markAllAsRead: () => Promise<void>;
  addRealtimeNotification: (notification: NotificationResponse) => void;
}
export interface AiState {
  draftStatus: ReadonlyMap<TransactionDraftDto, "saving" | "saved">;
  saveDraft: (draft: TransactionDraftDto, input: TransactionRequest) => Promise<boolean>;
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
  createSession: () => Promise<boolean>;
  renameSession: (sessionId: string, title: string) => Promise<void>;
  deleteSession: (sessionId: string) => Promise<void>;
  sendMessageStream: (text: string) => Promise<void>;
  scanReceipt: (file: File) => Promise<boolean>;
  dismissDraft: (index: number, draftSubIndex?: number) => void;
  abortStream: () => void;
}
export interface GroupState {
  groupsLoaded: boolean;
  previewInvitation: (token: string) => Promise<import("./group").ExpenseGroupInvitationPreview>;
  subscribeFamilyChanges: () => () => void;
  subscribeMessages: (groupId: string, currentUserId?: string) => () => void;
  groups: ExpenseGroup[];
  selectedGroup: ExpenseGroup | null;
  balances: GroupBalancesResponse | null;
  expenses: ExpenseGroupPageResponse<GroupExpense>;
  settlements: ExpenseGroupPageResponse<GroupSettlement>;
  historyLoading: boolean;
  loadHistory: (
    kind: "expenses" | "settlements",
    page: number,
    size: number
  ) => Promise<void>;
  pendingRequests: ExpenseGroupMember[];
  latestInvitation: ExpenseGroupInvitation | null;
  loadingGroups: boolean;
  loadingDetail: boolean;
  submitting: boolean;
  messages: GroupMessage[];
  sendingMessage: boolean;
  messagePage: number;
  hasMoreMessages: boolean;
  loadingMoreMessages: boolean;
  loadMoreMessages: (groupId: string) => Promise<void>;
  receivedInvitations: ReceivedGroupInvitation[];
  refreshGroupLedgerSilently: (groupId: string) => Promise<void>;
  inviteFriend: (groupId: string, friendUserId: string) => Promise<boolean>;
  sendMessage: (groupId: string, content: string, file?: File | null) => Promise<boolean>;
  appendRealtimeMessage: (msg: GroupMessage) => void;
  clearFamilyAccess: (groupId: string) => void;
  fetchGroups: () => Promise<void>;
  selectGroup: (groupId: string) => Promise<void>;
  createGroup: (name: string, groupType?: NonNullable<ExpenseGroup["groupType"]>) => Promise<boolean>;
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
  renameGroup: (groupId: string, name: string) => Promise<boolean>;
  deleteGroup: (groupId: string) => Promise<boolean>;
  reviewSettlement: (
    groupId: string,
    settlementId: string,
    status: GroupSettlementStatus,
    toWalletId?: string
  ) => Promise<boolean>;
  fetchReceivedInvitations: () => Promise<void>;
  respondToInvitation: (
    invitationId: string,
    decision: GroupReviewDecision,
    groupId: string
  ) => Promise<void>;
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
export interface AdminDashboardState {
  summary: AdminDashboardSummary | null;
  registrations: AdminRegistrationPoint[];
  transactions: AdminTransactionPoint[];
  topCategories: AdminTopCategory[];
  health: AdminSystemHealth | null;
  loading: boolean;
  healthLoading: boolean;
  fetchDashboard: (months?: number) => Promise<void>;
  refreshHealth: () => Promise<void>;
}
