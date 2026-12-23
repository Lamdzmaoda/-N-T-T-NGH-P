import api from "@/lib/axios";
import type { ApiResponse } from "@/types/api";
import type {
  FriendRequestItem,
  FriendSummary,
  UserSearchResult,
} from "@/types/social";

export const friendService = {
  search: async (keyword: string): Promise<UserSearchResult[]> => {
    const res = await api.get<ApiResponse<UserSearchResult[]>>("/friends/search", {
      params: { keyword },
    });
    return res.data.result ?? [];
  },

  listFriends: async (): Promise<FriendSummary[]> => {
    const res = await api.get<ApiResponse<FriendSummary[]>>("/friends");
    return res.data.result ?? [];
  },

  getIncoming: async (): Promise<FriendRequestItem[]> => {
    const res = await api.get<ApiResponse<FriendRequestItem[]>>("/friends/requests/incoming");
    return res.data.result ?? [];
  },

  getOutgoing: async (): Promise<FriendRequestItem[]> => {
    const res = await api.get<ApiResponse<FriendRequestItem[]>>("/friends/requests/outgoing");
    return res.data.result ?? [];
  },

  sendRequest: async (targetUserId: string): Promise<FriendRequestItem> => {
    const res = await api.post<ApiResponse<FriendRequestItem>>("/friends/requests", {
      targetUserId,
    });
    return res.data.result!;
  },

  accept: async (requestId: string): Promise<void> => {
    await api.post(`/friends/requests/${requestId}/accept`);
  },

  reject: async (requestId: string): Promise<void> => {
    await api.post(`/friends/requests/${requestId}/reject`);
  },

  cancelSent: async (requestId: string): Promise<void> => {
    await api.delete(`/friends/requests/${requestId}`);
  },

  unfriend: async (friendUserId: string): Promise<void> => {
    await api.delete(`/friends/${friendUserId}`);
  },
};
