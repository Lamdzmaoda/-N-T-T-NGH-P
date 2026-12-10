import axios from "axios";
import api from "@/lib/axios";
import { API_URL } from "@/config/api";
import type { ApiResponse } from "@/types/api";
import type {
  AuthResponse,
  AvatarUpload,
  ChangePasswordRequest,
  User,
  UserUpdateRequest,
} from "@/types/User";

export const authService = {
  // Đúng thứ tự: phone trước full_name (khớp AuthState)
  signUp: async (
    username: string,
    password: string,
    email: string,
    phone: string,
    full_name: string,
  ): Promise<ApiResponse<User>> => {
    const res = await api.post<ApiResponse<User>>("/users", {
      username,
      password,
      email,
      phone,
      full_name,
    });
    return res.data;
  },

  signIn: async (username: string, password: string) => {
    const res = await api.post<ApiResponse<AuthResponse>>("/auth/token", {
      username,
      password,
    });
    return res.data;
  },

  // Gửi refresh token trong body vì RN không có cookie
  signOut: async (refreshToken?: string) => {
    await api.post("/auth/logout", { token: refreshToken });
  },

  fetchMe: async (): Promise<User> => {
    const res = await api.get<ApiResponse<User>>("/users/myInfo");
    return res.data.result!;
  },

  // Dùng axios raw để không gắn access token cũ / không đệ quy interceptor
  refresh: async (refreshToken: string): Promise<AuthResponse> => {
    const res = await axios.post<ApiResponse<AuthResponse>>(
      `${API_URL}/auth/refresh`,
      { token: refreshToken },
    );
    return res.data.result!;
  },

  outboundGoogleLogin: async (code: string) => {
    const res = await api.post<ApiResponse<AuthResponse>>(
      "/auth/outbound/google",
      {},
      { params: { code } },
    );
    return res.data;
  },

  verifyOtp: async (email: string, otp: string) => {
    const res = await api.post<ApiResponse<AuthResponse>>("/auth/verify-otp", {
      email,
      otp,
    });
    return res.data;
  },

  resendOtp: async (email: string) => {
    await api.post("/auth/resend-otp", { email });
  },

  updateProfile: async (
    userId: string,
    data: UserUpdateRequest,
  ): Promise<ApiResponse<User>> => {
    const res = await api.put<ApiResponse<User>>(`/users/${userId}`, data);
    return res.data;
  },

  // RN upload: dùng { uri, name, type }, không dùng File
  uploadAvatar: async (asset: AvatarUpload): Promise<ApiResponse<User>> => {
    const formData = new FormData();
    formData.append("file", {
      uri: asset.uri,
      name: asset.name,
      type: asset.type,
    } as any);

    const res = await api.post<ApiResponse<User>>("/users/avatar", formData);
    return res.data;
  },

  changePassword: async (
    data: ChangePasswordRequest,
  ): Promise<ApiResponse<void>> => {
    const res = await api.put<ApiResponse<void>>("/users/changePassword", data);
    return res.data;
  },

  changeUsername: async (username: string): Promise<AuthResponse> => {
    const res = await api.put<ApiResponse<AuthResponse>>("/users/changeUsername", { username });
    return res.data.result!;
  },

  changeCurrency: async (currency: string): Promise<User> => {
    const res = await api.put<ApiResponse<User>>("/users/currency", { currency });
    return res.data.result!;
  },

  sendChangeEmailOtp: async (email: string): Promise<void> => {
    await api.post<ApiResponse<void>>("/users/email/send-otp", { email });
  },

  verifyChangeEmail: async (email: string, otp: string): Promise<User> => {
    const res = await api.post<ApiResponse<User>>("/users/email/verify-change", { email, otp });
    return res.data.result!;
  },
};