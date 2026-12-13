import api from "@/lib/axios";
import type { ApiResponse } from "@/types/api";
import type {
  ExpenseGroup,
  ExpenseGroupInvitation,
  ExpenseGroupInvitationPreview,
  ExpenseGroupMember,
  ExpenseGroupPageResponse,
  GroupBalancesResponse,
  GroupExpense,
  GroupExpenseInput,
  GroupMemberPaymentInfoInput,
  GroupReviewDecision,
  GroupSettlement,
  GroupSettlementInput,
  GroupSettlementStatus,
} from "@/types/group";

export const groupService = {
  listMine: async (): Promise<ExpenseGroup[]> => {
    const res = await api.get<ApiResponse<ExpenseGroupPageResponse<ExpenseGroup>>>("/groups", {
      params: { size: 50 },
    });
    return res.data.result?.items ?? [];
  },

  create: async (name: string): Promise<ExpenseGroup> => {
    const res = await api.post<ApiResponse<ExpenseGroup>>("/groups", { name });
    return res.data.result!;
  },

  getGroup: async (groupId: string): Promise<ExpenseGroup> => {
    const res = await api.get<ApiResponse<ExpenseGroup>>(`/groups/${groupId}`);
    return res.data.result!;
  },

  createInvitation: async (groupId: string): Promise<ExpenseGroupInvitation> => {
    const res = await api.post<ApiResponse<ExpenseGroupInvitation>>(`/groups/${groupId}/invitation`);
    return res.data.result!;
  },

  revokeInvitation: async (groupId: string): Promise<void> => {
    await api.delete(`/groups/${groupId}/invitation`);
  },

  previewInvitation: async (token: string): Promise<ExpenseGroupInvitationPreview> => {
    const res = await api.post<ApiResponse<ExpenseGroupInvitationPreview>>("/groups/invitations/preview", {
      token,
    });
    return res.data.result!;
  },

  requestJoin: async (token: string): Promise<ExpenseGroupMember> => {
    const res = await api.post<ApiResponse<ExpenseGroupMember>>("/groups/invitations/join", { token });
    return res.data.result!;
  },

  getPendingRequests: async (groupId: string): Promise<ExpenseGroupMember[]> => {
    const res = await api.get<ApiResponse<ExpenseGroupPageResponse<ExpenseGroupMember>>>(
      `/groups/${groupId}/join-requests`,
      { params: { size: 50 } }
    );
    return res.data.result?.items ?? [];
  },

  reviewJoinRequest: async (
    groupId: string,
    requestId: string,
    decision: GroupReviewDecision
  ): Promise<void> => {
    await api.patch(`/groups/${groupId}/join-requests/${requestId}`, { decision });
  },

  updateMyPaymentInfo: async (groupId: string, data: GroupMemberPaymentInfoInput): Promise<void> => {
    await api.put(`/groups/${groupId}/me/payment-info`, data);
  },

  leaveGroup: async (groupId: string): Promise<void> => {
    await api.delete(`/groups/${groupId}/members/me`);
  },

  removeMember: async (groupId: string, memberId: string): Promise<void> => {
    await api.delete(`/groups/${groupId}/members/${memberId}`);
  },

  listExpenses: async (groupId: string): Promise<GroupExpense[]> => {
    const res = await api.get<ApiResponse<ExpenseGroupPageResponse<GroupExpense>>>(
      `/groups/${groupId}/expenses`,
      { params: { size: 50 } }
    );
    return res.data.result?.items ?? [];
  },

  createExpense: async (groupId: string, data: GroupExpenseInput): Promise<GroupExpense> => {
    const res = await api.post<ApiResponse<GroupExpense>>(`/groups/${groupId}/expenses`, data);
    return res.data.result!;
  },

  voidExpense: async (groupId: string, expenseId: string): Promise<void> => {
    await api.delete(`/groups/${groupId}/expenses/${expenseId}`);
  },

  getBalances: async (groupId: string): Promise<GroupBalancesResponse> => {
    const res = await api.get<ApiResponse<GroupBalancesResponse>>(`/groups/${groupId}/balances`);
    return res.data.result!;
  },

  listSettlements: async (groupId: string): Promise<GroupSettlement[]> => {
    const res = await api.get<ApiResponse<ExpenseGroupPageResponse<GroupSettlement>>>(
      `/groups/${groupId}/settlements`,
      { params: { size: 50 } }
    );
    return res.data.result?.items ?? [];
  },

  createSettlement: async (groupId: string, data: GroupSettlementInput): Promise<GroupSettlement> => {
    const res = await api.post<ApiResponse<GroupSettlement>>(`/groups/${groupId}/settlements`, data);
    return res.data.result!;
  },

  reviewSettlement: async (
    groupId: string,
    settlementId: string,
    status: GroupSettlementStatus,
    toWalletId?: string
  ): Promise<GroupSettlement> => {
    const res = await api.patch<ApiResponse<GroupSettlement>>(
      `/groups/${groupId}/settlements/${settlementId}`,
      { status, toWalletId }
    );
    return res.data.result!;
  },
};
