import { getErrorMessage } from "@/lib/errorHandler";
import { savingsService } from "@/services/savingsService";
import { walletService } from "@/services/walletService";
import type { WalletState } from "@/types/store";
import type {
  Wallet,
  WalletCreationRequest,
  WalletUpdateRequest,
} from "@/types/wallet";
import { toast } from "sonner";
import { create } from "zustand";

let latestToggleTotalRequest = 0;
let walletRevision = 0;

export const useWalletStore = create<WalletState>((set, get) => ({
  wallets: [],
  walletsLoaded: false,
  togglingIds: new Set(),
  loadLinkedWalletIds: async (signal) => {
    const goals = await savingsService.getSavings(signal);
    const linkedWalletIds = new Set(goals.map(goal => goal.walletId));
    if (!signal.aborted) set({ linkedWalletIds });
    return linkedWalletIds;
  },
  loadTransactionWallets: async (signal) => {
    const [wallets, linkedIds] = await Promise.all([
      get().loadWalletOptions(signal),
      get().loadLinkedWalletIds(signal),
    ]);
    return wallets.filter(wallet => !linkedIds.has(wallet.id));
  },
  totalBalance: null,
  loading: false,
  submitting: false,

  fetchTotalBalance: async () => {
    const request = ++latestToggleTotalRequest;
    try {
      set({ loading: true });
      const totalBalance = await walletService.getTotalBalance();
      if (request === latestToggleTotalRequest) set({ totalBalance });
    } catch (error) {
      console.error("Lỗi lấy tổng số dư: ", error);
      toast.error(getErrorMessage(error, "Không thể tải tổng tài sản"));
    } finally {
      set({ loading: false });
    }
  },
  // Forms render their own loading and retry controls instead of a global toast.
  loadWalletOptions: async (signal) => {
    const revision = walletRevision;
    const wallets = await walletService.getMyWallet();
    if (!signal?.aborted && revision === walletRevision) set({ wallets, walletsLoaded: true });
    return wallets;
  },
  fetchMyWallets: async () => {
    try {
      set({ loading: true });
      await get().loadWalletOptions();
    } catch (error) {
      console.error("lỗi lấy danh sách ví: ", error);
      toast.error(getErrorMessage(error, "Không thể tải danh sách ví"));
    } finally {
      set({ loading: false });
    }
  },
  createWallet: async (data: WalletCreationRequest) => {
    try {
      set({ submitting: true });
      await walletService.createWallet(data);
      walletRevision++;
      toast.success("Tạo ví mới thành công");
      await Promise.all([get().fetchMyWallets(), get().fetchTotalBalance()]);
      return true;
    } catch (error) {
      console.error("Lỗi tạo ví:", error);
      toast.error(getErrorMessage(error, "Không thể tạo ví mới"));
      return false;
    } finally {
      set({ submitting: false });
    }
  },
  updateWallet: async (id: string, data: WalletUpdateRequest) => {
    try {
      set({ submitting: true });
      await walletService.updateWallet(data, id);
      walletRevision++;
      toast.success("Cập nhập thông tin ví thành công");
      await Promise.all([get().fetchMyWallets(), get().fetchTotalBalance()]);
      return true;
    } catch (error) {
      console.error("Lỗi cập nhật ví:", error);
      toast.error(getErrorMessage(error, "Không thể cập nhật ví"));
      return false;
    } finally {
      set({ submitting: false });
    }
  },
  toggleIncludeInTotal: async (wallet: Wallet) => {
    if (get().togglingIds.has(wallet.id)) return false;
    const newStatus = !(get().wallets.find(item => item.id === wallet.id)?.includeInTotal ?? wallet.includeInTotal);
    set(state => ({ togglingIds: new Set(state.togglingIds).add(wallet.id) }));
    try {
      await walletService.transferState(wallet.id);
      walletRevision++;
      set((state) => ({
        wallets: state.wallets.map((item) => item.id === wallet.id ? { ...item, includeInTotal: newStatus } : item),
      }));
      toast.success(
          newStatus
          ? `Đã tính ví "${wallet.name}" vào tổng tài sản`
          : `Đã loại ví "${wallet.name}" khỏi tổng tài sản`
      );
      const request = ++latestToggleTotalRequest;
      try {
        const totalBalance = await walletService.getTotalBalance();
        if (request === latestToggleTotalRequest) set({ totalBalance });
      } catch (error) {
        if (request === latestToggleTotalRequest) {
          toast.error(getErrorMessage(error, "Không thể cập nhật tổng tài sản. Vui lòng thử tải lại."));
        }
      }
      return true;
    } catch (error) {
      console.error("Lỗi cập nhật trạng thái tính tổng:", error);
      toast.error(getErrorMessage(error, "Không thể cập nhật trạng thái ví"));
      return false;
    } finally {
      set(state => {
        const togglingIds = new Set(state.togglingIds);
        togglingIds.delete(wallet.id);
        return { togglingIds };
      });
    }
  },
  deleteWallet: async (id: string) => {
    try {
      set({ submitting: true });
      await walletService.deleteWallet(id);
      walletRevision++;
      toast.success("Đã xóa ví thành công");
      await Promise.all([get().fetchMyWallets(), get().fetchTotalBalance()]);
      return true;
    } catch (error) {
      console.error("Lỗi xóa ví:", error);
      toast.error(getErrorMessage(error, "Không thể xóa ví"));
      return false;
    } finally{
        set({ submitting: false });
    }
  },
}));
