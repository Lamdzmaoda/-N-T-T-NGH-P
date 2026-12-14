import api from "@/lib/axios";
import type { ApiResponse } from "@/types/api";
import type {
  AdminRoleOption,
  AdminUserCreatePayload,
  AdminUserFilterParams,
  AdminUserUpdatePayload,
  PageResponse,
  User,
} from "@/types/User";

const buildQuery = (params: AdminUserFilterParams) => {
  const query = new URLSearchParams();
  if (params.keyword) query.append("keyword", params.keyword);
  if (params.role) query.append("role", params.role);
  if (params.status !== undefined) query.append("status", String(params.status));
  if (params.emailVerified !== undefined)
    query.append("emailVerified", String(params.emailVerified));
  if (params.startDate) query.append("startDate", params.startDate);
  if (params.endDate) query.append("endDate", params.endDate);
  if (params.page !== undefined) query.append("page", String(params.page));
  if (params.size !== undefined) query.append("size", String(params.size));
  const qs = query.toString();
  return qs ? `?${qs}` : "";
};

export const adminService = {
  getUsers: async (params: AdminUserFilterParams): Promise<PageResponse<User>> => {
    const res = await api.get<ApiResponse<PageResponse<User>>>(
      `/admin/users${buildQuery(params)}`,
    );
    return res.data.result!;
  },

  getUser: async (userId: string): Promise<User> => {
    const res = await api.get<ApiResponse<User>>(`/admin/users/${userId}`);
    return res.data.result!;
  },

  getRoleOptions: async (): Promise<AdminRoleOption[]> => {
    const res = await api.get<ApiResponse<AdminRoleOption[]>>("/admin/users/roles");
    return res.data.result!;
  },

  createUser: async (data: AdminUserCreatePayload): Promise<User> => {
    const res = await api.post<ApiResponse<User>>("/admin/users", data);
    return res.data.result!;
  },

  updateUser: async (
    userId: string,
    data: AdminUserUpdatePayload,
  ): Promise<User> => {
    const res = await api.put<ApiResponse<User>>(`/admin/users/${userId}`, data);
    return res.data.result!;
  },

  setUserStatus: async (userId: string, active: boolean): Promise<User> => {
    const res = await api.patch<ApiResponse<User>>(
      `/admin/users/${userId}/status`,
      { active },
    );
    return res.data.result!;
  },

  resetUserPassword: async (userId: string): Promise<string> => {
    const res = await api.post<ApiResponse<string>>(
      `/admin/users/${userId}/reset-password`,
    );
    return res.data.result!;
  },
};