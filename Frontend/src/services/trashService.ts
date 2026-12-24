import api from "@/lib/axios";
import type { Transaction } from "@/types/transaction";
import type { Wallet } from "@/types/wallet";
import type { BudgetProgressResponse } from "@/types/budget";
import type { Category } from "@/types/category";
import type { RecurringTransaction } from "@/types/recurring";

export const trashService = {
  // Giao dịch
  getTransactions: async () =>
    (await api.get("/transactions/trash")).data.result as Transaction[],
  restoreTransaction: async (id: string) => {
    await api.put(`/transactions/trash/${id}/restore`);
  },
  deleteTransaction: async (id: string) => {
    await api.delete(`/transactions/trash/${id}`);
  },

  // Ví
  getWallets: async () =>
    (await api.get("/wallets/trash")).data.result as Wallet[],
  restoreWallet: async (id: string) => {
    await api.patch(`/wallets/${id}`);
  },
  deleteWallet: async (id: string) => {
    await api.delete(`/wallets/trash/${id}`);
  },

  // Ngân sách
  getBudgets: async () =>
    (await api.get("/budgets/trash")).data.result as BudgetProgressResponse[],
  restoreBudget: async (id: string) => {
    await api.put(`/budgets/trash/${id}/restore`);
  },
  deleteBudget: async (id: string) => {
    await api.delete(`/budgets/trash/${id}`);
  },

  // Danh mục cá nhân (chỉ khôi phục, không xóa vĩnh viễn)
  getCategories: async () =>
    (await api.get("/categories/trash")).data.result as Category[],
  restoreCategory: async (id: string) => {
    await api.put(`/categories/trash/${id}`);
  },

  // Giao dịch định kỳ
  getRecurrings: async () =>
    (await api.get("/recurring-transactions/trash")).data.result as RecurringTransaction[],
  restoreRecurring: async (id: string) => {
    await api.put(`/recurring-transactions/trash/${id}/restore`);
  },
  deleteRecurring: async (id: string) => {
    await api.delete(`/recurring-transactions/trash/${id}`);
  },
};
