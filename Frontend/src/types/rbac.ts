export interface PermissionItem {
  name: string;
  description?: string | null;
  roleCount?: number;
  create_at?: string;
  update_at?: string;
}

export interface RoleDetail {
  name: string;
  description?: string | null;
  permissions: PermissionItem[];
  userCount: number;
  create_at?: string;
  update_at?: string;
}

export interface RoleCreateRequest {
  name: string;
  description?: string;
  permissions: string[];
}

export interface RoleUpdateRequest {
  description?: string;
  permissions: string[];
}

export interface PermissionCreateRequest {
  name: string;
  description?: string;
}

export const SYSTEM_ROLES = ["ADMIN", "USER"] as const;
