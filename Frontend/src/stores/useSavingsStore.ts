import { create } from "zustand";
import { getErrorMessage } from "@/lib/errorHandler";
import { savingsService, type SavingGoal, type SavingGoalInput } from "@/services/savingsService";
import { useAuthStore } from "./useAuthStore";

type SavingChange =
  | { type: "create"; input: SavingGoalInput }
  | { type: "edit"; id: string; input: SavingGoalInput }
  | { type: "deposit" | "withdraw"; id: string; input: { walletId: string; amount: number; note?: string } }
  | { type: "remove"; id: string; destinationWalletId?: string };

interface SavingsState {
  ownerId?: string;
  goals?: SavingGoal[];
  error?: string;
  loadGoals: (ownerId: string) => Promise<void>;
  saveGoal: (ownerId: string, change: SavingChange) => Promise<void>;
}

export const useSavingsStore = create<SavingsState>((set, get) => {
  let latestRequest = 0;
  const isCurrentOwner = (ownerId: string) => useAuthStore.getState().user?.id === ownerId;

  return {
    async loadGoals(ownerId) {
      if (!isCurrentOwner(ownerId)) return;
      const request = ++latestRequest;
      set({ ownerId, goals: undefined, error: undefined });
      try {
        const goals = await savingsService.list();
        if (request === latestRequest && isCurrentOwner(ownerId)) set({ goals });
      } catch (error) {
        if (request === latestRequest && isCurrentOwner(ownerId)) {
          set({ error: getErrorMessage(error, "Không thể tải mục tiêu tiết kiệm.") });
        }
      }
    },

    async saveGoal(ownerId, change) {
      if (!isCurrentOwner(ownerId)) throw new Error("Phiên đăng nhập đã thay đổi.");
      switch (change.type) {
        case "create":
          await savingsService.create(change.input);
          break;
        case "edit":
          await savingsService.edit(change.id, change.input);
          break;
        case "deposit":
        case "withdraw":
          await savingsService.transfer(change.id, change.type, change.input);
          break;
        case "remove":
          await savingsService.remove(change.id, change.destinationWalletId);
          break;
      }
      if (get().ownerId === ownerId) void get().loadGoals(ownerId);
    },
  };
});
