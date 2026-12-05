import { getErrorMessage } from "@/lib/errorHandler";
import { savingsService } from "@/services/savingsService";
import type { SavingGoalRequest } from "@/types/saving";
import { useAuthStore } from "./useAuthStore";
import type { SavingsState } from "@/types/store";
import { toast } from "sonner";
import { create } from "zustand";

let latestListRequest = 0;

export const useSavingStore = create<SavingsState>((set, get) => ({
  savings: [],
  loading: false,
  submitting: false,

  fetchAllGoals: async (signal) => {
    const ownerId = useAuthStore.getState().user?.id;
    if (!ownerId) return;
    const request = ++latestListRequest;
    try {
      set({ ownerId, loading: true, error: undefined, savings: [] });
      const savings = await savingsService.getSavings(signal);
      if (!signal?.aborted && request === latestListRequest) set({ savings });
    } catch (error) {
      if (signal?.aborted || request !== latestListRequest) return;
      console.error("Lỗi tải danh sách tiết kiệm:", error);
      set({ error: getErrorMessage(error, "Không thể tải danh sách tiết kiệm") });
    } finally {
      if (request === latestListRequest) set({ loading: false });
    }
  },
  fetchGoalById: async (id) => {
    try {
      return await savingsService.getBySavingById(id);
    } catch (error) {
      console.error("Lỗi tải mục tiêu tiết kiệm:", error);
      toast.error(getErrorMessage(error, "Không thể tải mục tiêu tiết kiệm"));
    }
  },
  createGoal: async (data: SavingGoalRequest) => {
    const ownerId = get().ownerId;
    try {
      set({ submitting: true });
      const saving = await savingsService.createSaving(data);
      if (get().ownerId !== ownerId) return false;
      set((state) => ({ savings: [...state.savings, saving] }));
      return true;
    } catch (error) {
      console.error("Lỗi tạo mục tiêu tiết kiệm:", error);
      toast.error(getErrorMessage(error, "Không thể tạo mục tiêu tiết kiệm"));
      return false;
    } finally {
      set({ submitting: false });
    }
  },
  updateGoal: async (id, data) => {
    try {
      set({ submitting: true });
      const saving = await savingsService.updateSaving(id, data);
      set((state) => ({ savings: state.savings.map((s) => (s.id === id ? saving : s)) }));
      return true;
    } catch (error) {
      console.error("Lỗi cập nhật mục tiêu tiết kiệm:", error);
      toast.error(getErrorMessage(error, "Không thể cập nhật mục tiêu tiết kiệm"));
      return false;
    } finally {
      set({ submitting: false });
    }
  },
  deleteGoal: async (id, destinationWalletId) => {
    try {
      set({ submitting: true });
      await savingsService.deleteSaving(id, destinationWalletId);
      set((state) => ({ savings: state.savings.filter((s) => s.id !== id) }));
      return true;
    } catch (error) {
      console.error("Lỗi xóa mục tiêu tiết kiệm:", error);
      toast.error(getErrorMessage(error, "Không thể xóa mục tiêu tiết kiệm"));
      return false;
    } finally {
      set({ submitting: false });
    }
  },
  depositGoal: async (id, data) => {
    try {
      set({ submitting: true });
      const saving = await savingsService.deposit(id, data);
      set((state) => ({ savings: state.savings.map((s) => (s.id === id ? saving : s)) }));
      return true;
    } catch (error) {
      console.error("Lỗi nạp tiền vào mục tiêu tiết kiệm:", error);
      toast.error(getErrorMessage(error, "Không thể nạp tiền vào mục tiêu tiết kiệm"));
      return false;
    } finally {
      set({ submitting: false });
    }
  },
  withdrawGoal: async (id, data) => {
    try {
      set({ submitting: true });
      const saving = await savingsService.withdraw(id, data);
      set((state) => ({ savings: state.savings.map((s) => (s.id === id ? saving : s)) }));
      return true;
    } catch (error) {
      console.error("Lỗi rút tiền khỏi mục tiêu tiết kiệm:", error);
      toast.error(getErrorMessage(error, "Không thể rút tiền khỏi mục tiêu tiết kiệm"));
      return false;
    } finally {
      set({ submitting: false });
    }
  },
  fulfillGoal: async (id, data) => {
    try {
      set({ submitting: true });
      const saving = await savingsService.fulfill(id, data);
      set((state) => ({ savings: state.savings.map((s) => (s.id === id ? saving : s)) }));
      return true;
    } catch (error) {
      console.error("Lỗi hoàn thành mục tiêu tiết kiệm:", error);
      toast.error(getErrorMessage(error, "Không thể hoàn thành mục tiêu tiết kiệm"));
      return false;
    } finally {
      set({ submitting: false });
    }
  },
}));
