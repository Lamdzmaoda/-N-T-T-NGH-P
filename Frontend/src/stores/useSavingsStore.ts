import { getErrorMessage } from "@/lib/errorHandler";
import { savingsService } from "@/services/savingsService";
import { walletService } from "@/services/walletService";
import type { SavingGoal } from "@/types/saving";
import { useAuthStore } from "./useAuthStore";
import { useWalletStore } from "./useWalletStore";
import type { SavingsState } from "@/types/store";
import { toast } from "sonner";
import { create } from "zustand";

export const useSavingStore = create<SavingsState>((set, get) => {
  let latestListRequest = 0;
  let latestMutation = 0;
  const isCurrent = (ownerId?: string) =>
    !!ownerId && get().ownerId === ownerId && useAuthStore.getState().user?.id === ownerId;

  async function save(
    submit: () => Promise<SavingGoal | void>,
    fallback: string,
    removeId?: string,
  ) {
    const ownerId = get().ownerId;
    if (!isCurrent(ownerId) || get().submitting) return false;
    const request = ++latestMutation;
    const current = () => request === latestMutation && isCurrent(ownerId);
    set({ submitting: true });
    try {
      const saved = await submit();
      if (!current()) return false;
      latestListRequest++;
      if (removeId !== undefined) {
        set(state => ({ savings: state.savings.filter(goal => goal.id !== removeId) }));
      } else if (saved) {
        set(state => ({
          savings: state.savings.some(goal => goal.id === saved.id)
            ? state.savings.map(goal => goal.id === saved.id ? saved : goal)
            : [...state.savings, saved],
        }));
      } else {
        throw new Error(fallback);
      }
      return true;
    } catch (error) {
      if (current()) toast.error(getErrorMessage(error, fallback));
      return false;
    } finally {
      if (current()) set({ submitting: false });
    }
  }

  return {
    savings: [],
    goalsLoaded: false,
    loading: false,
    submitting: false,
    assetUpdates: {},

    fetchAllGoals: async (signal) => {
      const ownerId = useAuthStore.getState().user?.id;
      if (!ownerId) return;
      const request = ++latestListRequest;
      const current = () => request === latestListRequest && isCurrent(ownerId);
      if (ownerId !== get().ownerId) set({ assetUpdates: {}, submitting: false });
      const cached = ownerId === get().ownerId && get().goalsLoaded;
      set({ ownerId, loading: !cached, goalsLoaded: cached, error: undefined });
      try {
        const savings = await savingsService.getSavings(signal);
        if (!signal?.aborted && current()) set({ savings, goalsLoaded: true });
      } catch (error) {
        if (signal?.aborted || !current()) return;
        const message = getErrorMessage(error, "Không thể tải danh sách tiết kiệm");
        if (cached) toast.error(message);
        else set({ error: message });
      } finally {
        if (current()) set({ loading: false });
      }
    },
    fetchGoalById: async (id) => {
      try {
        return await savingsService.getBySavingById(id);
      } catch (error) {
        toast.error(getErrorMessage(error, "Không thể tải mục tiêu tiết kiệm"));
      }
    },

    updateGoalAsset: async (walletId, toggle) => {
      const { ownerId, assetUpdates } = get();
      const status = assetUpdates[walletId];
      if (!isCurrent(ownerId) || status === "updating" || status === "checking") return;
      const mark = (value: SavingsState["assetUpdates"][string]) =>
        set(state => ({ assetUpdates: { ...state.assetUpdates, [walletId]: value } }));

      mark(toggle ? "updating" : "checking");
      // PATCH inverts the flag. Even after a network error, only GET may be retried.
      if (toggle) {
        try {
          await walletService.transferState(walletId);
        } catch (error) {
          if (isCurrent(ownerId)) toast.error(getErrorMessage(error, "Không thể cập nhật cách tính tổng tài sản."));
        }
        if (!isCurrent(ownerId)) return;
        void useWalletStore.getState().fetchTotalBalance();
      }
      try {
        const wallet = await walletService.getWalletById(walletId);
        if (!isCurrent(ownerId)) return;
        useWalletStore.setState(state => ({
          wallets: state.wallets.map(item => item.id === walletId ? wallet : item),
        }));
        mark(undefined);
      } catch (error) {
        if (!isCurrent(ownerId)) return;
        mark("failed");
        toast.error(getErrorMessage(error, "Không thể tải trạng thái tính vào tổng tài sản."));
      }
    },

    createGoal: data => save(() => savingsService.createSaving(data), "Không thể tạo mục tiêu tiết kiệm"),
    updateGoal: (id, data) => save(() => savingsService.updateSaving(id, data), "Không thể cập nhật mục tiêu tiết kiệm"),
    deleteGoal: (id, destinationWalletId) => save(
      () => savingsService.deleteSaving(id, destinationWalletId), "Không thể xóa mục tiêu tiết kiệm", id,
    ),
    depositGoal: (id, data) => save(() => savingsService.deposit(id, data), "Không thể nạp tiền vào mục tiêu tiết kiệm"),
    withdrawGoal: (id, data) => save(() => savingsService.withdraw(id, data), "Không thể rút tiền khỏi mục tiêu tiết kiệm"),
    fulfillGoal: (id, data) => save(() => savingsService.fulfill(id, data), "Không thể hoàn thành mục tiêu tiết kiệm"),
  };
});
