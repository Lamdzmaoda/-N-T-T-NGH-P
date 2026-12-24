import { create } from "zustand";
import { trashService } from "@/services/trashService";
import type { Transaction } from "@/types/transaction";
import type { Wallet } from "@/types/wallet";
import type { BudgetProgressResponse } from "@/types/budget";
import type { Category } from "@/types/category";
import type { RecurringTransaction } from "@/types/recurring";

export type TrashTab = "transactions" | "wallets" | "budgets" | "categories" | "recurrings";

interface TrashState {
  ownerId: string | null;
  loaded: boolean;
  loading: boolean;
  transactions: Transaction[];
  wallets: Wallet[];
  budgets: BudgetProgressResponse[];
  categories: Category[];
  recurrings: RecurringTransaction[];
  fetchAll: (ownerId: string, options?: { silent?: boolean }) => Promise<void>;
  restoreItem: (type: TrashTab, id: string) => Promise<void>;
  deleteItem: (type: Exclude<TrashTab, "categories">, id: string) => Promise<void>;
  reset: () => void;
}

const initialData = {
  ownerId: null as string | null,
  loaded: false,
  loading: false,
  transactions: [] as Transaction[],
  wallets: [] as Wallet[],
  budgets: [] as BudgetProgressResponse[],
  categories: [] as Category[],
  recurrings: [] as RecurringTransaction[],
};

export const useTrashStore = create<TrashState>((set, get) => ({
  ...initialData,

  fetchAll: async (ownerId, options) => {
    const state = get();
    const sameOwner = state.ownerId === ownerId;
    const isSilent = options?.silent && sameOwner && state.loaded;

    if (!isSilent) {
      set({
        loading: true,
        ...(sameOwner ? {} : { ...initialData, ownerId, loading: true }),
      });
    }

    try {
      const [tx, wl, bg, ct, rc] = await Promise.all([
        trashService.getTransactions(),
        trashService.getWallets(),
        trashService.getBudgets(),
        trashService.getCategories(),
        trashService.getRecurrings(),
      ]);

      // Bỏ qua nếu đã đổi tài khoản trong lúc request đang chạy
      if (get().ownerId && get().ownerId !== ownerId) return;

      set({
        ownerId,
        loaded: true,
        loading: false,
        transactions: tx ?? [],
        wallets: wl ?? [],
        budgets: bg ?? [],
        categories: ct ?? [],
        recurrings: rc ?? [],
      });
    } catch (error) {
      set({ loading: false });
      throw error;
    }
  },

  restoreItem: async (type, id) => {
    if (type === "transactions") {
      await trashService.restoreTransaction(id);
      set((s) => ({ transactions: s.transactions.filter((i) => i.id !== id) }));
    } else if (type === "wallets") {
      await trashService.restoreWallet(id);
      set((s) => ({ wallets: s.wallets.filter((i) => i.id !== id) }));
    } else if (type === "budgets") {
      await trashService.restoreBudget(id);
      set((s) => ({ budgets: s.budgets.filter((i) => i.id !== id) }));
    } else if (type === "categories") {
      await trashService.restoreCategory(id);
      set((s) => ({ categories: s.categories.filter((i) => i.id !== id) }));
    } else {
      await trashService.restoreRecurring(id);
      set((s) => ({ recurrings: s.recurrings.filter((i) => i.id !== id) }));
    }
  },

  deleteItem: async (type, id) => {
    if (type === "transactions") {
      await trashService.deleteTransaction(id);
      set((s) => ({ transactions: s.transactions.filter((i) => i.id !== id) }));
    } else if (type === "wallets") {
      await trashService.deleteWallet(id);
      set((s) => ({ wallets: s.wallets.filter((i) => i.id !== id) }));
    } else if (type === "budgets") {
      await trashService.deleteBudget(id);
      set((s) => ({ budgets: s.budgets.filter((i) => i.id !== id) }));
    } else {
      await trashService.deleteRecurring(id);
      set((s) => ({ recurrings: s.recurrings.filter((i) => i.id !== id) }));
    }
  },

  reset: () => set({ ...initialData }),
}));
