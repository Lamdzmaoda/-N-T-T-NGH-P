export type GroupMemberStatus = "PENDING" | "ACTIVE" | "REJECTED" | "LEFT";
export type GroupSplitMode = "EQUAL" | "EXACT";
export type GroupSettlementStatus = "PENDING" | "CONFIRMED" | "REJECTED" | "CANCELLED";
export type GroupReviewDecision = "APPROVE" | "REJECT";

export interface ExpenseGroup {
  id: string;
  name: string;
  ownerDisplayName: string;
  owner: boolean;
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
  name: string;
  spentOn: string;
  amount: number;
  splitMode: GroupSplitMode;
  shares: GroupExpenseShare[];
}

export interface GroupBalance {
  memberId: string;
  displayName: string;
  netAmount: number;
}

export interface GroupSuggestedPayment {
  fromMemberId: string;
  toMemberId: string;
  amount: number;
  vietQrUrl?: string | null;
}

export interface GroupBalancesResponse {
  balances: GroupBalance[];
  suggestions: GroupSuggestedPayment[];
}

export interface GroupSettlement {
  id: string;
  fromMemberId: string;
  toMemberId: string;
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
