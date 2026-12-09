import { create } from 'zustand';

import { getErrorMessage } from '@/lib/errorHandler';
import { toast } from '@/lib/toast';
import { budgetService } from '@/services/budgetService';
import type { BudgetRequest } from '@/types/budget';
import type { BudgetState } from '@/types/store';

export const useBudgetStore = create<BudgetState>((set, get) => ({
  budgets: [],
  loading: false,
  submitting: false,

  fetchBudgetProgress: async (month, year) => {
    try {
      set({ loading: true });
      const budgets = await budgetService.getBudgetProgress(month, year);
      set({ budgets });
    } catch (error) {
      console.error('Lỗi tải ngân sách:', error);
      toast.error(getErrorMessage(error, 'Không thể tải danh sách ngân sách'));
    } finally {
      set({ loading: false });
    }
  },

  createBudget: async (data: BudgetRequest) => {
    try {
      set({ submitting: true });
      await budgetService.createBudget(data);
      toast.success('Tạo hạn mức thành công');
      await get().fetchBudgetProgress(data.month, data.year);
      return true;
    } catch (error) {
      console.error('Lỗi khi tạo hạn mức:', error);
      toast.error(getErrorMessage(error, 'Không thể tạo hạn mức'));
      return false;
    } finally {
      set({ submitting: false });
    }
  },

  updateBudget: async (id: string, data: BudgetRequest) => {
    try {
      set({ submitting: true });
      await budgetService.updateBudget(id, data);
      toast.success('Cập nhật hạn mức thành công');
      await get().fetchBudgetProgress(data.month, data.year);
      return true;
    } catch (error) {
      console.error('Lỗi khi cập nhật hạn mức:', error);
      toast.error(getErrorMessage(error, 'Không thể cập nhật hạn mức'));
      return false;
    } finally {
      set({ submitting: false });
    }
  },

  deleteBudget: async (id: string, month?: number, year?: number) => {
    try {
      set({ submitting: true });
      await budgetService.deleteBudget(id);
      toast.success('Xóa hạn mức thành công');
      await get().fetchBudgetProgress(month, year);
      return true;
    } catch (error) {
      console.error('Lỗi khi xóa hạn mức:', error);
      toast.error(getErrorMessage(error, 'Không thể xóa ngân sách'));
      return false;
    } finally {
      set({ submitting: false });
    }
  },
}));
