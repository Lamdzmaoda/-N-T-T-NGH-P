import api from "@/lib/axios";
import type { ApiResponse } from "@/types/api";
import type {
  PermissionCreateRequest,
  PermissionItem,
  RoleCreateRequest,
  RoleDetail,
  RoleUpdateRequest,
} from "@/types/rbac";

export const rbacService = {
  getRoles: async (): Promise<RoleDetail[]> => {
    const res = await api.get<ApiResponse<RoleDetail[]>>("/admin/roles");
    return res.data.result!;
  },

  createRole: async (data: RoleCreateRequest): Promise<RoleDetail> => {
    const res = await api.post<ApiResponse<RoleDetail>>("/admin/roles", data);
    return res.data.result!;
  },

  updateRole: async (
    roleName: string,
    data: RoleUpdateRequest,
  ): Promise<RoleDetail> => {
    const res = await api.put<ApiResponse<RoleDetail>>(
      `/admin/roles/${roleName}`,
      data,
    );
    return res.data.result!;
  },

  deleteRole: async (roleName: string): Promise<void> => {
    await api.delete(`/admin/roles/${roleName}`);
  },

  getPermissions: async (): Promise<PermissionItem[]> => {
    const res = await api.get<ApiResponse<PermissionItem[]>>(
      "/admin/permissions",
    );
    return res.data.result!;
  },

  createPermission: async (
    data: PermissionCreateRequest,
  ): Promise<PermissionItem> => {
    const res = await api.post<ApiResponse<PermissionItem>>(
      "/admin/permissions",
      data,
    );
    return res.data.result!;
  },

  deletePermission: async (permissionName: string): Promise<void> => {
    await api.delete(`/admin/permissions/${permissionName}`);
  },
};
