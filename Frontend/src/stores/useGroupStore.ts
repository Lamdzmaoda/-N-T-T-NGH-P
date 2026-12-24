import { clearFamilyCache } from "./familyLedgerStore";
import { create } from "zustand";
import { toast } from "sonner";
import { getErrorMessage } from "@/lib/errorHandler";
import type { GroupMessage } from "@/types/group";
import { webSocketService } from "@/services/WebSocketService";
import { groupService } from "@/services/groupService";
import { useWalletStore } from "@/stores/useWalletStore";
import type { GroupState } from "@/types/store";

const emptyPage = () => ({
  items: [], page: 0, size: 10, totalElements: 0,
});

let latestGroupList = 0;
let selection = 0;
let background = 0;
let refreshQueued = false;


export const useGroupStore = create<GroupState>((set, get) => ({
  groups: [],
  groupsLoaded: false,
  selectedGroup: null,
  balances: null,
  expenses: emptyPage(),
  settlements: emptyPage(),
  historyLoading: false,
  pendingRequests: [],
  latestInvitation: null,
  loadingGroups: false,
  loadingDetail: false,
  submitting: false,
  messages: [],
  sendingMessage: false,
  receivedInvitations: [],
  messagePage: 0,
  hasMoreMessages: false,
  loadingMoreMessages: false,

  previewInvitation: token => groupService.previewInvitation(token),
  subscribeFamilyChanges: () => webSocketService.subscribeFamily(signal => {
    const state = get();
    if (signal.change === "CONNECTED") {
      if (state.selectedGroup?.groupType === "FAMILY_FINANCE") void state.fetchGroups();
      return;
    }
    if (signal.groupId !== state.selectedGroup?.id) return;
    if (signal.change === "ACCESS_REMOVED") {
      state.clearFamilyAccess(signal.groupId);
      void state.fetchGroups();
    } else if (signal.change === "MEMBERS") {
      void state.refreshGroupLedgerSilently(signal.groupId);
    }
  }),
  subscribeMessages: (groupId, currentUserId) =>
    webSocketService.subscribeGroupMessages(groupId, payload => {
      if (get().selectedGroup?.id !== groupId) return;
      const msg = payload as GroupMessage;
      get().appendRealtimeMessage(msg);
      if (msg.systemMessage && msg.senderUserId !== currentUserId) {
        void get().refreshGroupLedgerSilently(groupId);
      }
    }),

  clearFamilyAccess: (groupId) => {
    clearFamilyCache(groupId);
    const current = get().selectedGroup;
    if (current?.id !== groupId || current.groupType !== "FAMILY_FINANCE") return;
    selection++;
    refreshQueued = false;
    set(state => ({
      groups: state.groups.filter(group => group.id !== groupId),
      selectedGroup: null, latestInvitation: null, balances: null,
      loadingDetail: false, historyLoading: false, expenses: emptyPage(),
      settlements: emptyPage(), pendingRequests: [], messages: [],
    }));
  },

  fetchGroups: async () => {
    const request = ++latestGroupList;
    try {
      set({ loadingGroups: !get().groupsLoaded });
      const groups = await groupService.listMine();
      if (request !== latestGroupList) return;
      if (get().groups.some(old => old.groupType === "FAMILY_FINANCE" && !groups.some(g => g.id === old.id))) {
        clearFamilyCache();
      }
      set({ groups, groupsLoaded: true });
      const current = get().selectedGroup;
      if (!current && groups.length > 0) {
        await get().selectGroup(groups[0].id);
      } else if (current && groups.some(g => g.id === current.id)) {
        void get().refreshGroupLedgerSilently(current.id);
        const token = selection;
        const messages = await groupService.listMessages(current.id);
        if (request === latestGroupList && token === selection && get().selectedGroup?.id === current.id) {
          set(state => {
            const known = new Set(state.messages.map(message => message.id));
            const incoming = messages.filter(message => !known.has(message.id));
            if (!incoming.length) return state;
            return { messages: [...state.messages, ...incoming].sort((a, b) => a.createdAt.localeCompare(b.createdAt)) };
          });
        }
      } else if (current) {
        selection++;
        refreshQueued = false;
        set({
          historyLoading: false,
          loadingDetail: false,
          selectedGroup: null,
          balances: null,
          expenses: emptyPage(),
          settlements: emptyPage(),
          pendingRequests: [],
          messages: [],
        });
        if (groups.length > 0) await get().selectGroup(groups[0].id);
      }
    } catch (error) {
      toast.error(getErrorMessage(error, "Không thể tải danh sách nhóm."));
    } finally {
      if (request === latestGroupList) set({ loadingGroups: false });
    }
  },

  selectGroup: async (groupId: string) => {
    const token = ++selection;
    refreshQueued = false;
    try {
      set({
        historyLoading: false,
        loadingDetail: true,
        latestInvitation: null,
        messages: [],
        messagePage: 0,
        hasMoreMessages: false,
      });
      const group = await groupService.getGroup(groupId);
      const [balances, expenses, settlements, pendingRequests, messages] =
        await Promise.all([
          group.groupType === "FAMILY_FINANCE" ? null : groupService.getBalances(groupId),
          group.groupType === "FAMILY_FINANCE" ? emptyPage() : groupService.listExpenses(groupId),
          group.groupType === "FAMILY_FINANCE" ? emptyPage() : groupService.listSettlements(groupId),
          group.owner
            ? groupService.getPendingRequests(groupId)
            : Promise.resolve([]),
          groupService.listMessages(groupId),
        ]);
      if (token !== selection) return;
      set({
        selectedGroup: group,
        balances,
        expenses,
        settlements,
        pendingRequests,
        messages,
        messagePage: 0,
        hasMoreMessages: messages.length >= 50,
      });
    } catch (error) {
      if (token === selection) {
        toast.error(getErrorMessage(error, "Không thể tải dữ liệu sổ nhóm."));
      }
    } finally {
      if (token === selection) set({ loadingDetail: false });
    }
  },

  createGroup: async (name, groupType) => {
    try {
      set({ submitting: true });
      const created = await groupService.create(name, groupType);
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
      toast.success("Đã thu hồi link mời.");
    } catch (error) {
      toast.error(getErrorMessage(error, "Không thể thu hồi link mời."));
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
      toast.error(
        getErrorMessage(error, "Mã mời không hợp lệ hoặc đã hết hạn."),
      );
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
        decision === "APPROVE"
          ? "Đã duyệt thành viên vào nhóm."
          : "Đã từ chối yêu cầu.",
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
      toast.error(
        getErrorMessage(error, "Không thể cập nhật thông tin VietQR."),
      );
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
      toast.error(
        getErrorMessage(error, "Không thể rời nhóm khi vẫn còn công nợ."),
      );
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
      toast.error(
        getErrorMessage(error, "Không thể xóa thành viên khi còn công nợ."),
      );
    } finally {
      set({ submitting: false });
    }
  },

  createExpense: async (groupId, data) => {
    try {
      set({ submitting: true });
      await groupService.createExpense(groupId, data);
      toast.success("Đã ghi nhận khoản chi nhóm.");
      await get().refreshGroupLedgerSilently(groupId);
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
      await get().refreshGroupLedgerSilently(groupId);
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
      await get().refreshGroupLedgerSilently(groupId);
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
      await groupService.reviewSettlement(
        groupId,
        settlementId,
        status,
        toWalletId,
      );
      if (status === "CONFIRMED") {
        toast.success("Đã xác nhận nhận tiền hoàn trả.");
        const { fetchMyWallets, fetchTotalBalance } = useWalletStore.getState();
        await Promise.all([fetchMyWallets(), fetchTotalBalance()]);
      } else {
        toast.success("Đã cập nhật trạng thái hoàn trả.");
      }
      await get().refreshGroupLedgerSilently(groupId);
      return true;
    } catch (error) {
      toast.error(getErrorMessage(error, "Không thể xử lý khoản hoàn trả."));
      return false;
    } finally {
      set({ submitting: false });
    }
  },

  sendMessage: async (groupId: string, content: string, file?: File | null) => {
    try {
      set({ sendingMessage: true });
      const sent = await groupService.sendMessage(groupId, content, file);
      get().appendRealtimeMessage(sent);
      return true;
    } catch (error) {
      toast.error(getErrorMessage(error, "Không thể gửi tin nhắn."));
      return false;
    } finally {
      set({ sendingMessage: false });
    }
  },

  appendRealtimeMessage: (msg) => {
    set((state) => {
      if (state.selectedGroup?.id !== msg.groupId) return state;
      if (state.messages.some((m) => m.id === msg.id)) return state;
      return { messages: [...state.messages, msg] };
    });
  },
  inviteFriend: async (groupId: string, friendUserId: string) => {
    try {
      set({ submitting: true });
      const res = await groupService.inviteFriend(groupId, friendUserId);
      if (res.status === "ACTIVE") {
        toast.success("Bạn bè đã được duyệt vào nhóm.");
        await get().selectGroup(groupId);
      } else {
        toast.success("Đã gửi lời mời, chờ bạn bè xác nhận.");
      }
      return true;
    } catch (error) {
      toast.error(getErrorMessage(error, "Không thể mời bạn vào nhóm."));
      return false;
    } finally {
      set({ submitting: false });
    }
  },

  fetchReceivedInvitations: async () => {
    try {
      const receivedInvitations = await groupService.listReceivedInvitations();
      set({ receivedInvitations });
    } catch (error) {
      toast.error(getErrorMessage(error, "Không thể tải lời mời vào nhóm."));
    }
  },

  respondToInvitation: async (invitationId, decision, groupId) => {
    try {
      set({ submitting: true });
      await groupService.respondToInvitation(invitationId, decision);
      toast.success(
        decision === "APPROVE" ? "Đã tham gia nhóm." : "Đã từ chối lời mời.",
      );
      await get().fetchReceivedInvitations();
      if (decision === "APPROVE") {
        await get().fetchGroups();
        await get().selectGroup(groupId);
      }
    } catch (error) {
      toast.error(getErrorMessage(error, "Không thể xử lý lời mời vào nhóm."));
    } finally {
      set({ submitting: false });
    }
  },
  loadMoreMessages: async (groupId: string) => {
    const { loadingMoreMessages, hasMoreMessages, messagePage } = get();
    if (loadingMoreMessages || !hasMoreMessages) return;
    try {
      set({ loadingMoreMessages: true });
      const nextPage = messagePage + 1;
      const older = await groupService.listMessages(groupId, nextPage, 50);
      set((state) => {
        const existingIds = new Set(state.messages.map((m) => m.id));
        const uniqueOlder = older.filter((m) => !existingIds.has(m.id));
        return {
          messages: [...uniqueOlder, ...state.messages],
          messagePage: nextPage,
          hasMoreMessages: older.length >= 50,
        };
      });
    } catch (error) {
      toast.error(getErrorMessage(error, "Không thể tải thêm tin nhắn cũ."));
    } finally {
      set({ loadingMoreMessages: false });
    }
  },
  loadHistory: async (kind, page, size) => {
    const state = get();
    const id = state.selectedGroup?.id;
    if (state.selectedGroup?.groupType === "FAMILY_FINANCE") return;
    if (!id || state.loadingDetail || state.historyLoading || state.submitting) return;
    if (page < 0 || size < 1) return;

    const token = selection;
    const active = () => selection === token && get().selectedGroup?.id === id;
    // Nếu có cập nhật nền đang chạy, tải lại sau khi chuyển trang.
    set({ historyLoading: true });
    try {
      if (kind === "expenses") {
        const expenses = await groupService.listExpenses(id, page, size);
        if (active()) set({ expenses });
      } else {
        const settlements = await groupService.listSettlements(id, page, size);
        if (active()) set({ settlements });
      }
    } catch (error) {
      if (active()) toast.error(getErrorMessage(error, "Không thể chuyển trang."));
    } finally {
      if (active()) {
        set({ historyLoading: false });
        if (refreshQueued) {
          refreshQueued = false;
          void get().refreshGroupLedgerSilently(id);
        }
      }
    }
  },

  refreshGroupLedgerSilently: async (groupId) => {
    const state = get();
    if (state.loadingDetail || state.selectedGroup?.id !== groupId) return;
    if (state.historyLoading) {
      refreshQueued = true;
      return;
    }
    const token = selection;
    const seq = ++background;
    const e = state.expenses;
    const s = state.settlements;
    try {
      const group = await groupService.getGroup(groupId);
      const [balances, expenses, settlements, pendingRequests] = await Promise.all([
        group.groupType === "FAMILY_FINANCE" ? null : groupService.getBalances(groupId),
        group.groupType === "FAMILY_FINANCE" ? emptyPage() : groupService.listExpenses(groupId, e.page, e.size),
        group.groupType === "FAMILY_FINANCE" ? emptyPage() : groupService.listSettlements(groupId, s.page, s.size),
        group.owner ? groupService.getPendingRequests(groupId) : Promise.resolve([]),
      ]);
      const current = get();
      if (selection !== token || seq !== background ||
          current.selectedGroup?.id !== groupId) return;
      if (current.historyLoading) {
        refreshQueued = true;
        return;
      }
      if (current.expenses !== e || current.settlements !== s) {
        return get().refreshGroupLedgerSilently(groupId);
      }
      set({ selectedGroup: group, balances, expenses, settlements, pendingRequests });
    } catch (error) {
      if (selection === token && seq === background) {
        toast.error(getErrorMessage(error, "Chưa cập nhật được lịch sử nhóm."));
      }
    }
  },
  renameGroup: async (groupId: string, name: string) => {
    try {
      set({ submitting: true });
      const updated = await groupService.renameGroup(groupId, name);
      set((state) => ({
        selectedGroup:
          state.selectedGroup?.id === groupId ? updated : state.selectedGroup,
        groups: state.groups.map((g) => (g.id === groupId ? updated : g)),
      }));
      toast.success("Đã đổi tên nhóm.");
      return true;
    } catch (error) {
      toast.error(getErrorMessage(error, "Không thể đổi tên nhóm."));
      return false;
    } finally {
      set({ submitting: false });
    }
  },

  deleteGroup: async (groupId: string) => {
    try {
      set({ submitting: true });
      await groupService.deleteGroup(groupId);
      toast.success("Đã giải tán nhóm.");
      await get().fetchGroups();
      return true;
    } catch (error) {
      toast.error(
        getErrorMessage(error, "Không thể giải tán nhóm khi vẫn còn công nợ."),
      );
      return false;
    } finally {
      set({ submitting: false });
    }
  },
}));
