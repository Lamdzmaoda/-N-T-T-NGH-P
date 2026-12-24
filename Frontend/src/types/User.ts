export interface Role {
  name: string;
  description?: string;
  permissions?: {
    name: string;
    description?: string;
  }[];
}

export interface User {
  id: string;
  username: string;
  email: string;
  phone?: string | null;
  full_name?: string | null;
  dob?: string | null;
  avatarUrl?: string | null;
  bio?: string | null;
  roles?: Role[];
  isActive?: boolean;
  isEmailVerified?: boolean;
  provider?: string;
  create_at?: string;
  update_at?: string;
}
export interface SignUpRequest {
  username: string;
  password: string;
  email: string;
  full_name: string;
  dob: string;
  phone?: string;
}
export interface PageResponse<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  size: number;
  number: number;         // Trang hiện tại (0-indexed)
  first: boolean;
  last: boolean;
  empty: boolean;
}
export interface AdminUserFilterParams {
  keyword?: string;
  role?: string;
  status?: boolean;
  emailVerified?: boolean;
  startDate?: string;
  endDate?: string;
  page?: number;
  size?: number;
}

export interface AdminRoleOption {
  name: string;
  description?: string | null;
}

export interface AdminUserCreatePayload {
  username: string;
  email: string;
  password: string;
  phone?: string;
  full_name?: string;
  dob?: string;
  roles: string[];
  sendVerificationEmail: boolean;
}

export interface AdminUserUpdatePayload {
  phone?: string;
  full_name?: string;
  dob?: string;
  bio?: string;
  roles?: string[];
  emailVerified?: boolean;
}
export interface UserUpdateRequest {
  full_name: string;
  phone: string;
  dob?: string;
  bio?: string;
}
export interface ChangePasswordRequest {
  oldPassword: string;
  newPassword: string;
  confirmPassword: string;
}
