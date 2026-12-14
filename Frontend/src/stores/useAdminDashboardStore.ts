import { create } from "zustand";
import { toast } from "sonner";
import { adminDashboardService } from "@/services/adminDashboardService";
import type { AdminDashboardState } from "@/types/store";




export const useAdminDashboardStore = create<AdminDashboardState>((set) => ({
  summary: null,
  registrations: [],
  transactions: [],
  topCategories: [],
  health: null,
  loading: false,
  healthLoading: false,

  fetchDashboard: async (months = 6) => {
    try {
      set({ loading: true });
      const [summary, registrations, transactions, topCategories] =
        await Promise.all([
          adminDashboardService.getSummary(),
          adminDashboardService.getRegistrations(months),
          adminDashboardService.getTransactions(months),
          adminDashboardService.getTopCategories(),
        ]);
      set({ summary, registrations, transactions, topCategories });
    } catch (error) {
      console.error("Lỗi tải dashboard quản trị:", error);
      toast.error("Không thể tải số liệu tổng quan");
    } finally {
      set({ loading: false });
    }
  },

  refreshHealth: async () => {
    try {
      set({ healthLoading: true });
      const health = await adminDashboardService.getSystemHealth();
      set({ health });
    } catch (error) {
      console.error("Lỗi kiểm tra sức khỏe hệ thống:", error);
    } finally {
      set({ healthLoading: false });
    }
  },
}));