import { create } from 'zustand';

import { getErrorMessage } from '@/lib/errorHandler';
import { toast } from '@/lib/toast';
import { savingGoalService } from '@/services/savingGoalService';
import type {
  SavingDepositRequest,
  SavingFulfillRequest,
  SavingGoalRequest,
  SavingGoalUpdateRequest,
  SavingWithdrawRequest,
} from '@/types/saving';
import type { SavingGoalState } from '@/types/store';

import { useTransactionStore } from './useTransactionStore';
import { useWalletStore } from './useWalletStore';

const syncWalletsAndGoals = async (fetchGoals: () => Promise<void>) => {
  await Promise.all([
    fetchGoals(),
    useWalletStore.getState().fetchMyWallets(),
    useWalletStore.getState().fetchTotalBalance(),
  ]);
};

export const useSavingGoalStore = create<SavingGoalState>((set, get) => ({
  goals: [],
  loading: false,
  submitting: false,

  fetchGoals: async () => {
    try {
      set({ loading: true });
      const goals = await savingGoalService.getMyGoals();
      set({ goals });
    } catch (error) {
      console.error('Lỗi tải mục tiêu tiết kiệm:', error);
      toast.error(getErrorMessage(error, 'Không thể tải mục tiêu tiết kiệm'));
    } finally {
      set({ loading: false });
    }
  },

  createGoal: async (data: SavingGoalRequest) => {
    try {
      set({ submitting: true });
      await savingGoalService.createGoal(data);
      toast.success('Đã tạo mục tiêu tiết kiệm');
      await syncWalletsAndGoals(get().fetchGoals);
      return true;
    } catch (error) {
      console.error('Lỗi tạo mục tiêu tiết kiệm:', error);
      toast.error(getErrorMessage(error, 'Không thể tạo mục tiêu tiết kiệm'));
      return false;
    } finally {
      set({ submitting: false });
    }
  },

  updateGoal: async (id: string, data: SavingGoalUpdateRequest) => {
    try {
      set({ submitting: true });
      await savingGoalService.updateGoal(id, data);
      toast.success('Đã cập nhật mục tiêu tiết kiệm');
      await syncWalletsAndGoals(get().fetchGoals);
      return true;
    } catch (error) {
      console.error('Lỗi cập nhật mục tiêu:', error);
      toast.error(getErrorMessage(error, 'Không thể cập nhật mục tiêu'));
      return false;
    } finally {
      set({ submitting: false });
    }
  },

  depositMoney: async (id: string, data: SavingDepositRequest) => {
    try {
      set({ submitting: true });
      await savingGoalService.depositMoney(id, data);
      toast.success('Đã nạp tiền vào mục tiêu tiết kiệm');
      await syncWalletsAndGoals(get().fetchGoals);
      return true;
    } catch (error) {
      console.error('Lỗi nạp tiền tiết kiệm:', error);
      toast.error(getErrorMessage(error, 'Không thể nạp tiền vào mục tiêu'));
      return false;
    } finally {
      set({ submitting: false });
    }
  },

  withdrawMoney: async (id: string, data: SavingWithdrawRequest) => {
    try {
      set({ submitting: true });
      await savingGoalService.withdrawMoney(id, data);
      toast.success('Đã rút tiền về ví');
      await syncWalletsAndGoals(get().fetchGoals);
      return true;
    } catch (error) {
      console.error('Lỗi rút tiền tiết kiệm:', error);
      toast.error(getErrorMessage(error, 'Không thể rút tiền từ mục tiêu'));
      return false;
    } finally {
      set({ submitting: false });
    }
  },

  fulfillGoal: async (id: string, data: SavingFulfillRequest) => {
    try {
      set({ submitting: true });
      await savingGoalService.fulfillGoal(id, data);
      toast.success('Đã hiện thực hóa mục tiêu và ghi nhận chi tiêu');
      await Promise.all([
        syncWalletsAndGoals(get().fetchGoals),
        useTransactionStore.getState().fetchTransactions(),
        useTransactionStore.getState().fetchRecentTransactions(),
      ]);
      return true;
    } catch (error) {
      console.error('Lỗi hiện thực hóa mục tiêu:', error);
      toast.error(getErrorMessage(error, 'Không thể hiện thực hóa mục tiêu'));
      return false;
    } finally {
      set({ submitting: false });
    }
  },

  deleteGoal: async (id: string, destinationWalletId?: string) => {
    try {
      set({ submitting: true });
      await savingGoalService.deleteGoal(id, destinationWalletId);
      toast.success('Đã xóa mục tiêu tiết kiệm');
      await syncWalletsAndGoals(get().fetchGoals);
      return true;
    } catch (error) {
      console.error('Lỗi xóa mục tiêu tiết kiệm:', error);
      toast.error(getErrorMessage(error, 'Không thể xóa mục tiêu tiết kiệm'));
      return false;
    } finally {
      set({ submitting: false });
    }
  },
}));
