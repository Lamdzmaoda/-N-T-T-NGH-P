import api from "@/lib/axios";
import type { ApiResponse } from "@/types/api";
import type {
  AdminDashboardSummary,
  AdminRegistrationPoint,
  AdminSystemHealth,
  AdminTopCategory,
  AdminTransactionPoint,
} from "@/types/admin";

export const adminDashboardService = {
  getSummary: async (): Promise<AdminDashboardSummary> => {
    const res = await api.get<ApiResponse<AdminDashboardSummary>>(
      "/admin/dashboard/summary",
    );
    return res.data.result!;
  },

  getRegistrations: async (months = 6): Promise<AdminRegistrationPoint[]> => {
    const res = await api.get<ApiResponse<AdminRegistrationPoint[]>>(
      "/admin/dashboard/registrations",
      { params: { months } },
    );
    return res.data.result ?? [];
  },

  getTransactions: async (months = 6): Promise<AdminTransactionPoint[]> => {
    const res = await api.get<ApiResponse<AdminTransactionPoint[]>>(
      "/admin/dashboard/transactions",
      { params: { months } },
    );
    return res.data.result ?? [];
  },

  getTopCategories: async (
    days = 30,
    limit = 5,
  ): Promise<AdminTopCategory[]> => {
    const res = await api.get<ApiResponse<AdminTopCategory[]>>(
      "/admin/dashboard/top-categories",
      { params: { days, limit } },
    );
    return res.data.result ?? [];
  },

  getSystemHealth: async (): Promise<AdminSystemHealth> => {
    const res = await api.get<ApiResponse<AdminSystemHealth>>(
      "/admin/dashboard/system-health",
    );
    return res.data.result!;
  },
};