import { create } from "zustand";
import { getErrorMessage } from "@/lib/errorHandler";
import { toast } from "@/lib/toast";
import { groupService } from "@/services/groupService";
import { useWalletStore } from "@/stores/useWalletStore";
import type { GroupState } from "@/types/store";

export const useGroupStore = create<GroupState>((set, get) => ({
  groups: [],
  selectedGroup: null,
  balances: null,
  expenses: [],
  settlements: [],
  pendingRequests: [],
  latestInvitation: null,
  loadingGroups: false,
  loadingDetail: false,
  submitting: false,

  fetchGroups: async () => {
    try {
      set({ loadingGroups: true });
      const groups = await groupService.listMine();
      set({ groups });
      const current = get().selectedGroup;
      if (!current && groups.length > 0) {
        await get().selectGroup(groups[0].id);
      } else if (current && !groups.some((g) => g.id === current.id)) {
        set({
          selectedGroup: null,
          balances: null,
          expenses: [],
          settlements: [],
          pendingRequests: [],
        });
        if (groups.length > 0) await get().selectGroup(groups[0].id);
      }
    } catch (error) {
      toast.error(getErrorMessage(error, "Không thể tải danh sách nhóm."));
    } finally {
      set({ loadingGroups: false });
    }
  },

  selectGroup: async (groupId: string) => {
    try {
      set({ loadingDetail: true, latestInvitation: null });
      const group = await groupService.getGroup(groupId);
      const [balances, expenses, settlements, pendingRequests] = await Promise.all([
        groupService.getBalances(groupId),
        groupService.listExpenses(groupId),
        groupService.listSettlements(groupId),
        group.owner ? groupService.getPendingRequests(groupId) : Promise.resolve([]),
      ]);
      set({ selectedGroup: group, balances, expenses, settlements, pendingRequests });
    } catch (error) {
      toast.error(getErrorMessage(error, "Không thể tải dữ liệu sổ nhóm."));
    } finally {
      set({ loadingDetail: false });
    }
  },

  createGroup: async (name: string) => {
    try {
      set({ submitting: true });
      const created = await groupService.create(name);
      toast.success(`Đã tạo nhóm "${created.name}".`);
      await get().fetchGroups();
      await get().selectGroup(created.id);
      return true;
    } catch (error) {
      toast.error(getErrorMessage(error, "Không thể tạo nhóm."));
      return false;
    } finally {
      set({ submitting: false });
    }
  },

  createInvitation: async (groupId: string) => {
    try {
      set({ submitting: true });
      const invitation = await groupService.createInvitation(groupId);
      set({ latestInvitation: invitation });
      toast.success("Đã tạo mã mời mới (hiệu lực 7 ngày).");
    } catch (error) {
      toast.error(getErrorMessage(error, "Không thể tạo mã mời."));
    } finally {
      set({ submitting: false });
    }
  },

  revokeInvitation: async (groupId: string) => {
    try {
      set({ submitting: true });
      await groupService.revokeInvitation(groupId);
      set({ latestInvitation: null });
      toast.success("Đã thu hồi mã mời.");
    } catch (error) {
      toast.error(getErrorMessage(error, "Không thể thu hồi mã mời."));
    } finally {
      set({ submitting: false });
    }
  },

  requestJoin: async (token: string) => {
    try {
      set({ submitting: true });
      await groupService.requestJoin(token);
      toast.success("Đã gửi yêu cầu tham gia nhóm, chờ chủ nhóm duyệt.");
      return true;
    } catch (error) {
      toast.error(getErrorMessage(error, "Mã mời không hợp lệ hoặc đã hết hạn."));
      return false;
    } finally {
      set({ submitting: false });
    }
  },

  reviewJoinRequest: async (groupId, requestId, decision) => {
    try {
      set({ submitting: true });
      await groupService.reviewJoinRequest(groupId, requestId, decision);
      toast.success(
        decision === "APPROVE" ? "Đã duyệt thành viên vào nhóm." : "Đã từ chối yêu cầu."
      );
      await get().selectGroup(groupId);
    } catch (error) {
      toast.error(getErrorMessage(error, "Không thể xử lý yêu cầu tham gia."));
    } finally {
      set({ submitting: false });
    }
  },

  updatePaymentInfo: async (groupId, data) => {
    try {
      set({ submitting: true });
      await groupService.updateMyPaymentInfo(groupId, data);
      toast.success("Đã lưu thông tin VietQR nhận tiền.");
      await get().selectGroup(groupId);
      return true;
    } catch (error) {
      toast.error(getErrorMessage(error, "Không thể cập nhật thông tin VietQR."));
      return false;
    } finally {
      set({ submitting: false });
    }
  },

  leaveGroup: async (groupId) => {
    try {
      set({ submitting: true });
      await groupService.leaveGroup(groupId);
      toast.success("Bạn đã rời khỏi nhóm.");
      await get().fetchGroups();
      return true;
    } catch (error) {
      toast.error(getErrorMessage(error, "Không thể rời nhóm khi vẫn còn công nợ."));
      return false;
    } finally {
      set({ submitting: false });
    }
  },

  removeMember: async (groupId, memberId) => {
    try {
      set({ submitting: true });
      await groupService.removeMember(groupId, memberId);
      toast.success("Đã xóa thành viên khỏi nhóm.");
      await get().selectGroup(groupId);
    } catch (error) {
      toast.error(getErrorMessage(error, "Không thể xóa thành viên khi còn công nợ."));
    } finally {
      set({ submitting: false });
    }
  },

  createExpense: async (groupId, data) => {
    try {
      set({ submitting: true });
      await groupService.createExpense(groupId, data);
      toast.success("Đã ghi nhận khoản chi nhóm.");
      await get().selectGroup(groupId);
      return true;
    } catch (error) {
      toast.error(getErrorMessage(error, "Không thể tạo khoản chi nhóm."));
      return false;
    } finally {
      set({ submitting: false });
    }
  },

  voidExpense: async (groupId, expenseId) => {
    try {
      set({ submitting: true });
      await groupService.voidExpense(groupId, expenseId);
      toast.success("Đã hủy khoản chi.");
      await get().selectGroup(groupId);
    } catch (error) {
      toast.error(getErrorMessage(error, "Không thể hủy khoản chi."));
    } finally {
      set({ submitting: false });
    }
  },

  createSettlement: async (groupId, data) => {
    try {
      set({ submitting: true });
      await groupService.createSettlement(groupId, data);
      toast.success("Đã gửi yêu cầu hoàn trả, chờ người nhận xác nhận.");
      await get().selectGroup(groupId);
      return true;
    } catch (error) {
      toast.error(getErrorMessage(error, "Không thể tạo yêu cầu hoàn trả."));
      return false;
    } finally {
      set({ submitting: false });
    }
  },

  reviewSettlement: async (groupId, settlementId, status, toWalletId) => {
    try {
      set({ submitting: true });
      await groupService.reviewSettlement(groupId, settlementId, status, toWalletId);
      if (status === "CONFIRMED") {
        toast.success("Đã xác nhận nhận tiền hoàn trả.");
        const { fetchMyWallets, fetchTotalBalance } = useWalletStore.getState();
        await Promise.all([fetchMyWallets(), fetchTotalBalance()]);
      } else {
        toast.success("Đã cập nhật trạng thái hoàn trả.");
      }
      await get().selectGroup(groupId);
      return true;
    } catch (error) {
      toast.error(getErrorMessage(error, "Không thể xử lý khoản hoàn trả."));
      return false;
    } finally {
      set({ submitting: false });
    }
  },
}));
