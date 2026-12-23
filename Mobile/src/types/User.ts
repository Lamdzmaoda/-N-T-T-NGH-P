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
  dob?: string | null;       // Chuỗi ngày nhận từ API (ISO format hoặc dd/MM/yyyy)
  avatarUrl?: string | null; // Cần cho hiển thị avatar trên header / profile
  bio?: string | null;
  roles?: Role[];            // Cần cho việc phân quyền (ADMIN, USER, ...)
  isActive?: boolean;     // Trạng thái tài khoản (true: hoạt động, false: đã khóa)
  provider?: string;      // NORMAL, GOOGLE hoặc FACEBOOK
  currency?: string;      // VND, USD, EUR, JPY...
  create_at?: string;     // Ngày tạo
}
export interface AuthResponse {
  accessToken: string;
  refreshToken: string;
  authenticated: boolean;
}

export interface AvatarUpload {
  uri: string;
  name: string;
  type: string;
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
export interface AdminUserFilterParams{
  keyword?: string;
  role?: string;
  startDate?: string;
  endDate?: string;
  page?: number;
  size?: number;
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
