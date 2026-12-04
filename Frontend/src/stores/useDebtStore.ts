import { create } from "zustand";
import { getErrorMessage } from "@/lib/errorHandler";
import { debtService, type Debt, type DebtDetail, type DebtInput, type RepaymentInput } from "@/services/debtService";
import { useAuthStore } from "./useAuthStore";

interface DebtState {
  ownerId?: string;
  debts?: Debt[];
  error?: string;
  detail?: { ownerId: string; id: string; data?: DebtDetail; error?: string };
  loadDebts: (ownerId: string) => Promise<void>;
  loadDetail: (ownerId: string, id: string) => Promise<void>;
  createDebt: (ownerId: string, input: DebtInput) => Promise<void>;
  repayDebt: (ownerId: string, id: string, input: RepaymentInput) => Promise<void>;
}

export const useDebtStore = create<DebtState>((set, get) => {
  let latestList = 0;
  let latestDetail = 0;
  const isCurrentOwner = (ownerId: string) => useAuthStore.getState().user?.id === ownerId;

  return {
    async loadDebts(ownerId) {
      if (!isCurrentOwner(ownerId)) return;
      const request = ++latestList;
      set({ ownerId, debts: undefined, error: undefined });
      try {
        const debts = await debtService.list();
        if (request === latestList && isCurrentOwner(ownerId)) set({ debts });
      } catch (error) {
        if (request === latestList && isCurrentOwner(ownerId)) {
          set({ error: getErrorMessage(error, "Không thể tải sổ nợ.") });
        }
      }
    },

    async loadDetail(ownerId, id) {
      if (!isCurrentOwner(ownerId)) return;
      const request = ++latestDetail;
      set({ detail: { ownerId, id } });
      try {
        const data = await debtService.detail(id);
        if (request === latestDetail && isCurrentOwner(ownerId)) set({ detail: { ownerId, id, data } });
      } catch (error) {
        if (request === latestDetail && isCurrentOwner(ownerId)) {
          set({ detail: { ownerId, id, error: getErrorMessage(error, "Không thể tải chi tiết khoản nợ.") } });
        }
      }
    },

    async createDebt(ownerId, input) {
      if (!isCurrentOwner(ownerId)) throw new Error("Phiên đăng nhập đã thay đổi.");
      await debtService.create(input);
      if (get().ownerId === ownerId) void get().loadDebts(ownerId);
    },

    async repayDebt(ownerId, id, input) {
      if (!isCurrentOwner(ownerId)) throw new Error("Phiên đăng nhập đã thay đổi.");
      await debtService.repay(id, input);
      if (get().ownerId === ownerId) void get().loadDebts(ownerId);
      const detail = get().detail;
      if (detail?.ownerId === ownerId && detail.id === id) void get().loadDetail(ownerId, id);
    },
  };
});
