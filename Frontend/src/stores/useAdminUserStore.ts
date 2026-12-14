import { adminService } from "@/services/adminService";
import type { AdminUserState } from "@/types/store";
import type { AdminUserFilterParams } from "@/types/User";
import { toast } from "sonner";
import { create } from "zustand";

const defaultFilters: AdminUserFilterParams = {
  keyword: "",
  role: "",
  status: undefined,
  emailVerified: undefined,
  startDate: "",
  endDate: "",
  page: 0,
  size: 10,
};

export const useAdminUserStore = create<AdminUserState>((set, get) => ({
  userPage: null,
  roleOptions: [],
  loading: false,
  submitting: false,
  filters: { ...defaultFilters },

  setFilters: (newFilters) => {
    set((state) => ({ filters: { ...state.filters, ...newFilters } }));
  },

  resetFilters: () => {
    set({ filters: { ...defaultFilters } });
    get().fetchUsers(0);
  },

  fetchUsers: async (pageOverride) => {
    try {
      set({ loading: true });
      const currentFilters = get().filters;
      const targetPage =
        pageOverride !== undefined ? pageOverride : (currentFilters.page ?? 0);

      const data = await adminService.getUsers({
        ...currentFilters,
        page: targetPage,
      });

      set({
        userPage: data,
        filters: { ...currentFilters, page: targetPage },
      });
    } catch (error) {
      console.error("Lỗi tải danh sách người dùng:", error);
      toast.error("Không thể tải danh sách tài khoản");
    } finally {
      set({ loading: false });
    }
  },

  fetchRoleOptions: async () => {
    if (get().roleOptions.length > 0) return;
    try {
      const data = await adminService.getRoleOptions();
      set({ roleOptions: data });
    } catch (error) {
      console.error("Không tải được danh sách vai trò:", error);
    }
  },

  setUserStatus: async (userId, active) => {
    set({ submitting: true });
    try {
      await adminService.setUserStatus(userId, active);
      await get().fetchUsers();
    } finally {
      set({ submitting: false });
    }
  },

  resetUserPassword: async (userId) => {
    set({ submitting: true });
    try {
      await adminService.resetUserPassword(userId);
    } finally {
      set({ submitting: false });
    }
  },
}));