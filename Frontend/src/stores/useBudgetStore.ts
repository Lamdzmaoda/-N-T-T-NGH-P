import { getErrorMessage } from "@/lib/errorHandler";
import { budgetService } from "@/services/budgetService";
import type { BudgetState } from "@/types/store";
import { toast } from "sonner";
import { create } from "zustand";

export const useBudgetStore = create<BudgetState>((set, get) => {
  let dashboardRequest = 0;

  async function save(action: () => Promise<unknown>, success: string, fallback: string) {
    if (get().submitting) return false;
    set({ submitting: true });
    try {
      await action();
      toast.success(success);
      return true;
    } catch (error) {
      toast.error(getErrorMessage(error, fallback));
      return false;
    } finally {
      set({ submitting: false });
    }
  }

  return {
    budgets: [],
    loading: false,
    submitting: false,
    periodCache: {},
    periodView: null,

    clearPeriod: () => set({ periodView: null }),
    loadPeriod: async period => {
      // Each selection gets a new identity, even when retrying the same month.
      const cached = get().periodCache[period];
      const view = { period, result: cached ? { budgets: cached, error: null } : null };
      set({ periodView: view });
      const [year, month] = period.split("-").map(Number);
      try {
        const budgets = await budgetService.getBudgetProgress(month, year);
        if (get().periodView === view) {
          const entries = Object.entries(get().periodCache).filter(([key]) => key !== period);
          const periodCache = { ...Object.fromEntries(entries.slice(-11)), [period]: budgets };
          set({ periodCache, periodView: { period, result: { budgets, error: null } } });
        }
      } catch (error) {
        if (get().periodView !== view) return;
        const message = getErrorMessage(error, "Không thể tải ngân sách.");
        if (cached) toast.error(message);
        else set({ periodView: { period, result: { budgets: [], error: message } } });
      }
    },

    fetchBudgetProgress: async (month, year) => {
      const request = ++dashboardRequest;
      set({ loading: true });
      try {
        const budgets = await budgetService.getBudgetProgress(month, year);
        if (request === dashboardRequest) set({ budgets });
      } catch (error) {
        if (request === dashboardRequest) {
          toast.error(getErrorMessage(error, "Không thể tải tóm tắt tài chính"));
        }
      } finally {
        if (request === dashboardRequest) set({ loading: false });
      }
    },
    createBudget: data => save(
      () => budgetService.createBudget(data), "Tạo hạn mức thành công", "Không thể tạo hạn mức",
    ),
    updateBudget: (id, data) => save(
      () => budgetService.updateBudget(id, data), "Đã cập nhật hạn mức", "Không thể cập nhật hạn mức",
    ),
    deleteBudget: id => save(
      () => budgetService.deleteBudget(id), "Đã xóa ngân sách", "Không thể xóa ngân sách",
    ),
  };
});
