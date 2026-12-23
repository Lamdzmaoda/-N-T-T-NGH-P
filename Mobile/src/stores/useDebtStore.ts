import { create } from "zustand";
import { getErrorMessage } from "@/lib/errorHandler";
import { toast } from "@/lib/toast";
import { debtService } from "@/services/debtService";
import { receivableService } from "@/services/receivableService";
import { useWalletStore } from "@/stores/useWalletStore";
import type {
  Debt,
  DebtDetail,
  DebtInput,
  DebtUpdate,
  Receivable,
  ReceivableDetail,
  ReceivableInput,
  ReceivableRepaymentInput,
  ReceivableUpdate,
  RepaymentInput,
} from "@/types/debt";

interface DebtLedgerState {
  debts: Debt[];
  receivables: Receivable[];
  debtDetail: DebtDetail | null;
  receivableDetail: ReceivableDetail | null;
  loading: boolean;
  submitting: boolean;

  fetchAll: () => Promise<void>;
  loadDebtDetail: (id: string) => Promise<void>;
  loadReceivableDetail: (id: string) => Promise<void>;

  createDebt: (input: DebtInput) => Promise<boolean>;
  updateDebt: (id: string, input: DebtUpdate) => Promise<boolean>;
  repayDebt: (id: string, input: RepaymentInput) => Promise<boolean>;
  deleteDebt: (id: string) => Promise<boolean>;

  createReceivable: (input: ReceivableInput) => Promise<boolean>;
  updateReceivable: (id: string, input: ReceivableUpdate) => Promise<boolean>;
  collectReceivable: (id: string, input: ReceivableRepaymentInput) => Promise<boolean>;
  deleteReceivable: (id: string) => Promise<boolean>;
}

const syncWallets = async () => {
  const { fetchMyWallets, fetchTotalBalance } = useWalletStore.getState();
  await Promise.all([fetchMyWallets(), fetchTotalBalance()]);
};

export const useDebtStore = create<DebtLedgerState>((set, get) => ({
  debts: [],
  receivables: [],
  debtDetail: null,
  receivableDetail: null,
  loading: false,
  submitting: false,

  fetchAll: async () => {
    try {
      set({ loading: true });
      const [debts, receivables] = await Promise.all([
        debtService.list(),
        receivableService.list(),
      ]);
      set({ debts, receivables });
    } catch (error) {
      toast.error(getErrorMessage(error, "Không thể tải dữ liệu sổ nợ."));
    } finally {
      set({ loading: false });
    }
  },

  loadDebtDetail: async (id: string) => {
    try {
      const detail = await debtService.detail(id);
      set({ debtDetail: detail });
    } catch (error) {
      toast.error(getErrorMessage(error, "Không thể tải chi tiết khoản vay."));
    }
  },

  loadReceivableDetail: async (id: string) => {
    try {
      const detail = await receivableService.detail(id);
      set({ receivableDetail: detail });
    } catch (error) {
      toast.error(getErrorMessage(error, "Không thể tải chi tiết khoản cho vay."));
    }
  },

  createDebt: async (input) => {
    try {
      set({ submitting: true });
      await debtService.create(input);
      toast.success("Đã thêm khoản đi vay.");
      await Promise.all([get().fetchAll(), syncWallets()]);
      return true;
    } catch (error) {
      toast.error(getErrorMessage(error, "Không thể tạo khoản đi vay."));
      return false;
    } finally {
      set({ submitting: false });
    }
  },

  updateDebt: async (id, input) => {
    try {
      set({ submitting: true });
      await debtService.update(id, input);
      toast.success("Đã cập nhật khoản đi vay.");
      await get().fetchAll();
      return true;
    } catch (error) {
      toast.error(getErrorMessage(error, "Không thể cập nhật khoản đi vay."));
      return false;
    } finally {
      set({ submitting: false });
    }
  },

  repayDebt: async (id, input) => {
    try {
      set({ submitting: true });
      await debtService.repay(id, input);
      toast.success("Đã ghi nhận trả nợ.");
      await Promise.all([get().fetchAll(), get().loadDebtDetail(id), syncWallets()]);
      return true;
    } catch (error) {
      toast.error(getErrorMessage(error, "Không thể ghi nhận trả nợ."));
      return false;
    } finally {
      set({ submitting: false });
    }
  },

  deleteDebt: async (id) => {
    try {
      set({ submitting: true });
      await debtService.remove(id);
      set({ debtDetail: null });
      toast.success("Đã xóa khoản đi vay.");
      await Promise.all([get().fetchAll(), syncWallets()]);
      return true;
    } catch (error) {
      toast.error(getErrorMessage(error, "Không thể xóa khoản đi vay."));
      return false;
    } finally {
      set({ submitting: false });
    }
  },

  createReceivable: async (input) => {
    try {
      set({ submitting: true });
      await receivableService.create(input);
      toast.success("Đã ghi nhận khoản cho vay.");
      await Promise.all([get().fetchAll(), syncWallets()]);
      return true;
    } catch (error) {
      toast.error(getErrorMessage(error, "Không thể tạo khoản cho vay."));
      return false;
    } finally {
      set({ submitting: false });
    }
  },

  updateReceivable: async (id, input) => {
    try {
      set({ submitting: true });
      await receivableService.update(id, input);
      toast.success("Đã cập nhật khoản cho vay.");
      await get().fetchAll();
      return true;
    } catch (error) {
      toast.error(getErrorMessage(error, "Không thể cập nhật khoản cho vay."));
      return false;
    } finally {
      set({ submitting: false });
    }
  },

  collectReceivable: async (id, input) => {
    try {
      set({ submitting: true });
      await receivableService.collect(id, input);
      toast.success("Đã thu hồi tiền cho vay.");
      await Promise.all([get().fetchAll(), get().loadReceivableDetail(id), syncWallets()]);
      return true;
    } catch (error) {
      toast.error(getErrorMessage(error, "Không thể ghi nhận thu nợ."));
      return false;
    } finally {
      set({ submitting: false });
    }
  },

  deleteReceivable: async (id) => {
    try {
      set({ submitting: true });
      await receivableService.remove(id);
      set({ receivableDetail: null });
      toast.success("Đã xóa khoản cho vay.");
      await Promise.all([get().fetchAll(), syncWallets()]);
      return true;
    } catch (error) {
      toast.error(getErrorMessage(error, "Không thể xóa khoản cho vay."));
      return false;
    } finally {
      set({ submitting: false });
    }
  },
}));
