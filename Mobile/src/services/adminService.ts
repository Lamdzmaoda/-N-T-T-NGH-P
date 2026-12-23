import api from "@/lib/axios";
import type { ApiResponse } from "@/types/api";
import type {
  AdminAuditLogItem,
  AdminDashboardSummary,
  AdminPermissionItem,
  AdminRegistrationPoint,
  AdminRoleItem,
  AdminSystemHealth,
  AdminTransactionPoint,
  AdminUserItem,
} from "@/types/admin";
import type { AdminUserFilterParams, PageResponse, User } from "@/types/User";

export const adminService = {
  getUsers: async (
    params: AdminUserFilterParams,
  ): Promise<PageResponse<User>> => {
    const query = new URLSearchParams();
    if (params.keyword) query.append("keyword", params.keyword);
    if (params.role) query.append("role", params.role);
    if (params.startDate) query.append("startDate", params.startDate);
    if (params.endDate) query.append("endDate", params.endDate);
    if (params.page !== undefined) query.append("page", params.page.toString());
    if (params.size !== undefined) query.append("size", params.size.toString());

    const queryString = query.toString() ? `?${query.toString()}` : "";
    const res = await api.get<ApiResponse<PageResponse<User>>>(
      `/users/admin/list${queryString}`,
    );
    return res.data.result!;
  },

  toggleUserStatus: async (userId: string): Promise<User> => {
    const res = await api.put<ApiResponse<User>>(
      `/users/${userId}/toggle-status`,
    );
    return res.data.result!;
  },
  deleteUser: async (userId: string): Promise<void> => {
    await api.delete(`/users/${userId}`);
  },
  createUser: async (data: {
    username: string;
    email: string;
    password: string;
    phone: string;
    full_name?: string;
    dob?: string;
  }): Promise<User> => {
    const res = await api.post<ApiResponse<User>>("/users", data);
    return res.data.result!;
  },
  updateUser: async (
    userId: string,
    data: {
      phone: string;
      full_name?: string;
      dob?: string;
      bio?: string;
    },
  ): Promise<User> => {
    const res = await api.put<ApiResponse<User>>(`/users/${userId}`, data);
    return res.data.result!;
  },

  // ==================== ADMIN DASHBOARD ====================
  getDashboardSummary: async (): Promise<AdminDashboardSummary> => {
    const res = await api.get<ApiResponse<AdminDashboardSummary>>(
      "/admin/dashboard/summary",
    );
    return res.data.result!;
  },

  getSystemHealth: async (): Promise<AdminSystemHealth> => {
    const res = await api.get<ApiResponse<AdminSystemHealth>>(
      "/admin/dashboard/system-health",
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

  // ==================== ADMIN USERS (/admin/users) ====================
  getAdminUsers: async (params?: {
    keyword?: string;
    status?: boolean;
    page?: number;
    size?: number;
  }): Promise<PageResponse<AdminUserItem>> => {
    const res = await api.get<ApiResponse<PageResponse<AdminUserItem>>>(
      "/admin/users",
      { params: { size: 30, page: 0, ...params } },
    );
    return res.data.result!;
  },

  updateAdminUserStatus: async (
    userId: string,
    active: boolean,
  ): Promise<AdminUserItem> => {
    const res = await api.patch<ApiResponse<AdminUserItem>>(
      `/admin/users/${userId}/status`,
      { active },
    );
    return res.data.result!;
  },

  resetAdminUserPassword: async (userId: string): Promise<string> => {
    const res = await api.post<ApiResponse<string>>(
      `/admin/users/${userId}/reset-password`,
    );
    return res.data.result ?? "Đã gửi OTP đặt lại mật khẩu";
  },

  // ==================== ADMIN RBAC (/admin/roles, /admin/permissions) ====================
  getAdminRoles: async (): Promise<AdminRoleItem[]> => {
    const res = await api.get<ApiResponse<AdminRoleItem[]>>("/admin/roles");
    return res.data.result!;
  },

  createAdminRole: async (data: {
    name: string;
    description?: string;
    permissions?: string[];
  }): Promise<AdminRoleItem> => {
    const res = await api.post<ApiResponse<AdminRoleItem>>(
      "/admin/roles",
      data,
    );
    return res.data.result!;
  },

  deleteAdminRole: async (roleName: string): Promise<void> => {
    await api.delete(`/admin/roles/${encodeURIComponent(roleName)}`);
  },

  getAdminPermissions: async (): Promise<AdminPermissionItem[]> => {
    const res = await api.get<ApiResponse<AdminPermissionItem[]>>(
      "/admin/permissions",
    );
    return res.data.result!;
  },

  createAdminPermission: async (data: {
    name: string;
    description?: string;
  }): Promise<AdminPermissionItem> => {
    const res = await api.post<ApiResponse<AdminPermissionItem>>(
      "/admin/permissions",
      data,
    );
    return res.data.result!;
  },

  deleteAdminPermission: async (permissionName: string): Promise<void> => {
    await api.delete(
      `/admin/permissions/${encodeURIComponent(permissionName)}`,
    );
  },

  // ==================== ADMIN AUDIT LOGS (/admin/audit-logs) ====================
  getAuditLogs: async (params?: {
    keyword?: string;
    action?: string;
    page?: number;
    size?: number;
  }): Promise<PageResponse<AdminAuditLogItem>> => {
    const res = await api.get<ApiResponse<PageResponse<AdminAuditLogItem>>>(
      "/admin/audit-logs",
      { params: { size: 30, page: 0, ...params } },
    );
    return res.data.result!;
  },
};
