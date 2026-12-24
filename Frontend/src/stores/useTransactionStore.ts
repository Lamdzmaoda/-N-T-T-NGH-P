import { filterError } from "@/lib/transactionFilters";
import { analyticsService } from "@/services/analyticsService";
import { groupService } from "@/services/groupService";
import { familyService } from "@/services/familyService";
import { getErrorMessage } from "@/lib/errorHandler";
import { transactionService } from "@/services/transactionService";
import type { TransactionState } from "@/types/store";
import type { TransactionFilterParams } from "@/types/transaction";
import { toast } from "sonner";
import { create } from "zustand";
import { useWalletStore } from "./useWalletStore";

const defaultFilters: TransactionFilterParams = {
  walletId: "",
  categoryId: "",
  type: "",
  startDate: "",
  endDate: "",
  minAmount: "",
  maxAmount: "",
  keyword: "",
  page: 0,
  size: 10,
};
const syncWalletAndTransactions = async (
  fetchTransactions: () => Promise<void>,
  fetchRecentTransactions: () => Promise<void>
) => {
  await Promise.all([
    fetchTransactions(),
    fetchRecentTransactions(),
    useWalletStore.getState().fetchMyWallets(),
    useWalletStore.getState().fetchTotalBalance(),
  ]);
};
let latestListRequest = 0;

export const useTransactionStore = create<TransactionState>((set, get) => ({
    recentTransactions: [],
    transactionPage: null,
    trashTransactions: [],
    filters: defaultFilters,
    loading: false,
    submitting: false,
    exporting: false,

    // Calendar queries must never replace the filtered list or its pagination.
    fetchSummary: async (ownerId, month, year, signal) => {
      const context = { ownerId, month, year };
      try {
        const data = await analyticsService.getDashboardSummary(month, year);
        if (!signal.aborted) set({ summaryResult: { ...context, data } });
      } catch {
        if (!signal.aborted) set({ summaryResult: { ...context, error: true } });
      }
    },
    fetchCalendar: async (month, key, revision, signal) => {
      if (get().calendarResult?.key !== key) set({ calendarResult: undefined, dayResult: undefined });
      try {
        const data = await transactionService.calendar(month, signal);
        if (!signal.aborted) set({ calendarResult: { key, revision, data } });
      } catch (error) {
        if (!signal.aborted) set({ calendarResult: {
          key, revision, error: getErrorMessage(error, "Không tải được lịch tài chính."),
        } });
      }
    },
    fetchDay: async (day, page, size, retry, signal) => {
      const context = { day, page, retry };
      try {
        const data = await transactionService.getTransactions({ startDate: day.date, endDate: day.date, page, size });
        if (!signal.aborted) set({ dayResult: { ...context, data } });
      } catch (error) {
        if (!signal.aborted) set({ dayResult: {
          ...context, error: getErrorMessage(error, "Không tải được giao dịch."),
        } });
      }
    },
    uploadInvoice: file => transactionService.uploadInvoice(file),
    loadFamilies: async () => (await groupService.listMine()).filter(group => group.groupType === "FAMILY_FINANCE"),
    sharingStatus: (groupId, tx) => familyService.status(groupId, tx),
    shareExpense: (tx, target) => familyService.share(tx, target),
    withdrawShare: (groupId, tx) => familyService.withdraw(groupId, tx),

    setFilters: (newFilters) =>{
        set((state) => ({
            filters: { ...state.filters, ...newFilters},
        }));
    },
    resetFilters: () => {
        set({ filters: defaultFilters });
        get().fetchTransactions(0);
    },


    fetchRecentTransactions: async () => {
      try {
        const recentTransactions = await transactionService.getRecentTransaction();
        set({ recentTransactions });
      } catch (error) {
        toast.error(getErrorMessage(error, "Không thể tải giao dịch gần đây"));
      }
    },

    fetchTransactions: async (pageOverride) => {
      const request = ++latestListRequest;
      const filters = get().filters;
      if (filterError(filters)) {
        set({ loading: false });
        return;
      }
      const page = pageOverride ?? filters.page ?? 0;
      const listKey = JSON.stringify({ ...filters, page });
      set({ loading: get().listKey !== listKey });
      try {
        const transactionPage = await transactionService.getTransactions({ ...filters, page });
        if (request !== latestListRequest) return;
        // Preserve amount fields the user may still be editing.
        set((state) => ({ transactionPage, listKey, filters: { ...state.filters, page } }));
      } catch (error) {
        if (request === latestListRequest) {
          toast.error(getErrorMessage(error, "Không thể tải danh sách giao dịch"));
        }
      } finally {
        if (request === latestListRequest) set({ loading: false });
      }
    },
    createTransaction: async (data, sharing) => {
        try{
            set({ submitting: true });
            const created = await transactionService.createTransaction(data);
            if (sharing && data.type === "EXPENSE") {
              try {
                if (!created?.id) throw new Error("Thiếu mã giao dịch");
                await get().shareExpense(created.id, sharing);
                toast.success("Đã lưu và chia sẻ khoản chi");
              } catch {
                toast.warning("Đã lưu khoản chi. Mở chi tiết để kiểm tra hoặc thử lại chia sẻ. Không tạo lại giao dịch.");
              }
            } else toast.success("Thêm giao dịch thành công");
            await syncWalletAndTransactions(
                () => get().fetchTransactions(),
                get().fetchRecentTransactions
            ).catch(() => toast.warning("Đã lưu giao dịch. Vui lòng tải lại danh sách."));
            return true;
        }catch(error){
            console.error("Lỗi tạo giao dịch: ", error);
            toast.error(getErrorMessage(error,"Không thể tạo giao dịch"));
            return false;
        }finally{
            set({ submitting: false });
        }
    },
    transferMoney: async(data) =>{
        try{
            set({ submitting: true });
            await transactionService.transferMoney(data);
            toast.success("Chuyển tiền giữa 2 ví thành công");
            await syncWalletAndTransactions(
                () => get().fetchTransactions(),
                get().fetchRecentTransactions
            );
            return true;
        }catch(error){
            console.error("Lỗi chuyển tiền giữa 2 ví: ", error);
            toast.error(getErrorMessage(error,"Không thể chuyển tiền giữa 2 ví"));
            return false;
        }finally{
            set({ submitting: false });
        }
    },
    updateTransaction: async(id, data) => {
        try {
            set({submitting: true});
            await transactionService.updateTransaction(id, data);
            toast.success('Cập nhập giao dịch thành công');
            await syncWalletAndTransactions(
                () => get().fetchTransactions(),
                get().fetchRecentTransactions
            );                      
            return true;
        } catch (error) {
            console.error("Lỗi cập nhật giao dịch:", error);
      toast.error(getErrorMessage(error, "Không thể cập nhật giao dịch"));
      return false;
    } finally {
      set({ submitting: false });
    }
  },
  updateTransfer: async(id, data) => {
        try {
            set({submitting: true});
            await transactionService.updateTransfer(id, data);
            toast.success('Cập nhập giao dịch thành công');
            await syncWalletAndTransactions(
                () => get().fetchTransactions(),
                get().fetchRecentTransactions
            );                      
            return true;
        } catch (error) {
            console.error("Lỗi cập nhật giao dịch:", error);
      toast.error(getErrorMessage(error, "Không thể cập nhật giao dịch"));
      return false;
    } finally {
      set({ submitting: false });
    }
 },
 deleteTransaction: async(id) => {
    try {
        set({submitting: true});
        await transactionService.deleteTransaction(id);
        toast.success("Đã chuyển giao dịch vào thùng rác và hoàn trả số dư");
        await syncWalletAndTransactions(
        () => get().fetchTransactions(),
        get().fetchRecentTransactions
      );
      return true;
    } catch (error) {
      console.error("Lỗi xóa giao dịch:", error);
      toast.error(getErrorMessage(error, "Không thể xóa giao dịch"));
      return false;
    } finally {
      set({ submitting: false });
    }
 },
 fetchTrashTransactions: async () => {
    try {
      const trashTransactions = await transactionService.getTrashTransactions();
      set({ trashTransactions });
    } catch (error) {
      console.error("Lỗi lấy thùng rác:", error);
      toast.error(getErrorMessage(error, "Không thể tải thùng rác"));
    }
  },
 restoreTransaction: async (id) =>{
    try {
        set({submitting: true});
        await transactionService.restoreTransaction(id);
        toast.success("Đã khôi phục giao dịch thành công");
      await Promise.all([
        get().fetchTrashTransactions(),
        syncWalletAndTransactions(
          () => get().fetchTransactions(),
          get().fetchRecentTransactions
        ),
      ]);
      return true;
    } catch (error) {
      console.error("Lỗi khôi phục giao dịch:", error);
      toast.error(getErrorMessage(error, "Không thể khôi phục giao dịch"));
      return false;
    } finally {
      set({ submitting: false });
    }
  },
  permanentDeleteTransaction: async (id) => {
    try {
      set({ submitting: true });
      await transactionService.permanentDeleteTransaction(id);
      toast.success("Đã xóa vĩnh viễn giao dịch");
      await get().fetchTrashTransactions();
      return true;
    } catch (error) {
      console.error("Lỗi xóa vĩnh viễn:", error);
      toast.error(getErrorMessage(error, "Không thể xóa vĩnh viễn"));
      return false;
    } finally {
      set({ submitting: false });
    }
  },
  exportExcel: async() => {
    const error = filterError(get().filters);
    if (error) {
      toast.error(error);
      return;
    }
    try {
        set({exporting: true});
        await transactionService.exportToExcel(get().filters);
        toast.success("Đã xuất báo cáo Excel thành công");
    } catch (error) {
        console.error("Lỗi xuất Excel:", error);
      toast.error(getErrorMessage(error, "Không thể xuất file Excel"));
    } finally {
      set({ exporting: false });
    }
  },
}));
