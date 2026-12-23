import { create } from "zustand";
import { getErrorMessage } from "@/lib/errorHandler";
import { toast } from "@/lib/toast";
import { friendService } from "@/services/friendService";
import type { FriendState } from "@/types/store";

export const useFriendStore = create<FriendState>((set, get) => ({
  friends: [],
  incomingRequests: [],
  outgoingRequests: [],
  searchResults: [],
  loading: false,
  searching: false,
  submitting: false,

  fetchAll: async () => {
    try {
      set({ loading: true });
      const [friends, incomingRequests, outgoingRequests] = await Promise.all([
        friendService.listFriends(),
        friendService.getIncoming(),
        friendService.getOutgoing(),
      ]);
      set({ friends, incomingRequests, outgoingRequests });
    } catch (error) {
      toast.error(getErrorMessage(error, "Không thể tải danh sách bạn bè."));
    } finally {
      set({ loading: false });
    }
  },

  searchUsers: async (keyword: string) => {
    const trimmed = keyword.trim();
    if (!trimmed) {
      set({ searchResults: [] });
      return;
    }
    try {
      set({ searching: true });
      const searchResults = await friendService.search(trimmed);
      set({ searchResults });
    } catch (error) {
      toast.error(getErrorMessage(error, "Không thể tìm kiếm người dùng."));
    } finally {
      set({ searching: false });
    }
  },

  sendRequest: async (targetUserId: string) => {
    try {
      set({ submitting: true });
      await friendService.sendRequest(targetUserId);
      toast.success("Đã gửi lời mời kết bạn.");
      await get().fetchAll();
      set((state) => ({
        searchResults: state.searchResults.map((u) =>
          u.id === targetUserId ? { ...u, relationStatus: "PENDING_SENT" } : u
        ),
      }));
    } catch (error) {
      toast.error(getErrorMessage(error, "Không thể gửi lời mời kết bạn."));
    } finally {
      set({ submitting: false });
    }
  },

  acceptRequest: async (requestId: string) => {
    try {
      set({ submitting: true });
      await friendService.accept(requestId);
      toast.success("Đã chấp nhận kết bạn.");
      await get().fetchAll();
    } catch (error) {
      toast.error(getErrorMessage(error, "Không thể chấp nhận lời mời."));
    } finally {
      set({ submitting: false });
    }
  },

  rejectRequest: async (requestId: string) => {
    try {
      set({ submitting: true });
      await friendService.reject(requestId);
      toast.success("Đã từ chối lời mời.");
      await get().fetchAll();
    } catch (error) {
      toast.error(getErrorMessage(error, "Không thể từ chối lời mời."));
    } finally {
      set({ submitting: false });
    }
  },

  cancelSentRequest: async (requestId: string) => {
    try {
      set({ submitting: true });
      await friendService.cancelSent(requestId);
      toast.success("Đã hủy lời mời đã gửi.");
      await get().fetchAll();
    } catch (error) {
      toast.error(getErrorMessage(error, "Không thể hủy lời mời."));
    } finally {
      set({ submitting: false });
    }
  },

  unfriend: async (friendUserId: string) => {
    try {
      set({ submitting: true });
      await friendService.unfriend(friendUserId);
      toast.success("Đã hủy kết bạn.");
      await get().fetchAll();
    } catch (error) {
      toast.error(getErrorMessage(error, "Không thể hủy kết bạn."));
    } finally {
      set({ submitting: false });
    }
  },
}));
