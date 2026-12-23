export type GroupMemberStatus = "PENDING" | "ACTIVE" | "INVITED" | "REJECTED" | "LEFT";
export type GroupSplitMode = "EQUAL" | "EXACT";
export type GroupSettlementStatus = "PENDING" | "CONFIRMED" | "REJECTED" | "CANCELLED";
export type GroupReviewDecision = "APPROVE" | "REJECT";
export type ExpenseGroupType = "BILL_SPLIT" | "FAMILY_FINANCE";

export interface ExpenseGroup {
  groupType?: ExpenseGroupType | null;
  id: string;
  name: string;
  ownerDisplayName: string;
  owner: boolean;
  invitedUserIds?: string[];
  myBankName?: string | null;
  myBankAccount?: string | null;
  myBankAccountName?: string | null;
}

export interface ExpenseGroupMember {
  id: string;
  groupId: string;
  displayName: string;
  status: GroupMemberStatus;
}

export interface ExpenseGroupInvitation {
  token: string;
  expiresAt: string;
}

export interface ExpenseGroupInvitationPreview {
  name: string;
  ownerDisplayName: string;
  expiresAt: string;
}

export interface GroupExpenseShare {
  memberId: string;
  amount: number;
}

export interface GroupExpense {
  id: string;
  payerMemberId: string;
  payerDisplayName?: string;
  name: string;
  spentOn: string;
  amount: number;
  splitMode: GroupSplitMode;
  canVoid?: boolean;
  deleted?: boolean;
  voidedByDisplayName?: string | null;
  voidedAt?: string | null;
  shares: GroupExpenseShare[];
}

export interface GroupBalance {
  memberId: string;
  userId?: string;
  displayName: string;
  avatarUrl?: string | null;
  paidAmount?: number;
  shareAmount?: number;
  sentAmount?: number;
  receivedAmount?: number;
  pendingSentAmount?: number;
  pendingReceivedAmount?: number;
  netAmount: number;
}

export interface GroupSuggestedPayment {
  fromMemberId: string;
  toMemberId: string;
  amount: number;
  vietQrUrl?: string | null;
}

export interface GroupBalancesResponse {
  totalSpent?: number;
  totalConfirmedSettled?: number;
  totalPendingSettlement?: number;
  totalOutstanding?: number;
  balances: GroupBalance[];
  suggestions: GroupSuggestedPayment[];
}

export interface GroupSettlement {
  id: string;
  fromMemberId: string;
  fromDisplayName?: string;
  toMemberId: string;
  toDisplayName?: string;
  amount: number;
  fromWalletId?: string | null;
  toWalletId?: string | null;
  vietQrUrl?: string | null;
  status: GroupSettlementStatus;
  createdAt: string;
  reviewedAt?: string | null;
}

export interface ExpenseGroupPageResponse<T> {
  items: T[];
  page: number;
  size: number;
  totalElements: number;
}

export interface GroupExpenseInput {
  requestId: string;
  name: string;
  spentOn: string;
  amount: number;
  splitMode: GroupSplitMode;
  shares: { memberId: string; amount?: number }[];
}

export interface GroupSettlementInput {
  requestId: string;
  toMemberId: string;
  amount: number;
  fromWalletId?: string;
}

export interface GroupMemberPaymentInfoInput {
  bankName: string;
  bankAccount: string;
  bankAccountName?: string;
}

export interface GroupMessage {
  id: string;
  groupId: string;
  senderMemberId: string;
  senderUserId: string;
  senderDisplayName: string;
  imageUrl?: string | null;
  senderAvatarUrl?: string | null;
  systemMessage?: boolean;
  content: string;
  createdAt: string;
}

export interface ReceivedGroupInvitation {
  id: string;
  groupId: string;
  groupName: string;
  ownerDisplayName: string;
  createdAt: string;
}
