import { rbacService } from "@/services/rbacService";
import type { RbacState } from "@/types/store";
import { toast } from "sonner";
import { create } from "zustand";

export const useRbacStore = create<RbacState>((set, get) => ({
  roles: [],
  permissions: [],
  loading: false,
  submitting: false,

  fetchAll: async () => {
    try {
      set({ loading: true });
      const [roles, permissions] = await Promise.all([
        rbacService.getRoles(),
        rbacService.getPermissions(),
      ]);
      set({ roles, permissions });
    } catch (error) {
      console.error("Lỗi tải dữ liệu phân quyền:", error);
      toast.error("Không tải được dữ liệu vai trò / quyền");
    } finally {
      set({ loading: false });
    }
  },

  createRole: async (payload) => {
    set({ submitting: true });
    try {
      await rbacService.createRole(payload);
      await get().fetchAll();
    } finally {
      set({ submitting: false });
    }
  },

  updateRole: async (roleName, payload) => {
    set({ submitting: true });
    try {
      await rbacService.updateRole(roleName, payload);
      await get().fetchAll();
    } finally {
      set({ submitting: false });
    }
  },

  deleteRole: async (roleName) => {
    set({ submitting: true });
    try {
      await rbacService.deleteRole(roleName);
      await get().fetchAll();
    } finally {
      set({ submitting: false });
    }
  },

  createPermission: async (payload) => {
    set({ submitting: true });
    try {
      await rbacService.createPermission(payload);
      await get().fetchAll();
    } finally {
      set({ submitting: false });
    }
  },

  deletePermission: async (permissionName) => {
    set({ submitting: true });
    try {
      await rbacService.deletePermission(permissionName);
      await get().fetchAll();
    } finally {
      set({ submitting: false });
    }
  },
}));
