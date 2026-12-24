import { refreshSession } from "@/lib/session";
import api from "@/lib/axios";
import type { ApiResponse } from "@/types/api";
import type { ChangePasswordRequest, SignUpRequest, User, UserUpdateRequest } from "@/types/User";


export const authService = {
  signUp: async (data: SignUpRequest) => {
    const res = await api.post("/users", data, { withCredentials: true });
    return res.data;
  },

  signIn: async (username: string, password: string) => {
    const res = await api.post(
      "/auth/token",
      { username, password },
      { withCredentials: true },
    );
    return res.data;
  },
  signOut: async () => {
    return api.post("/auth/logout", {}, { withCredentials: true });
  },
  deleteMyAccount: async (confirm: string) => {
    return api.delete("/users/me", {
      params: { confirm },
      withCredentials: true,
    });
  },
  fetchMe: async () => {
    const res = await api.get("/users/myInfo", { withCredentials: true });
    return res.data.result!;
  },
  refresh: () => refreshSession(),
  outboundGoogleLogin: async (code: string) =>{
    const res =await api.post(`/auth/outbound/google?code=${code}`,{},
      { params: {code},
        withCredentials: true }
    );
    return res.data;
  },
  verifyOtp: async (email: string, otp: string) => {
    const res = await api.post(
      "/auth/verify-otp",
      { email, otp },
      { withCredentials: true }
    );
    return res.data;
  },
  resendOtp: async (email: string) => {
    const res = await api.post(
      "/auth/resend-otp",
      { email },
      { withCredentials: true }
    );
    return res.data;
  },
  updateProfile: async (userId: string, data: UserUpdateRequest) : Promise<ApiResponse<User>> =>
  {
    const res = await api.put(`/users/${userId}`, data);
    return res.data;
  },
  uploadAvatar: async(file: File): Promise<ApiResponse<User>> => {
    const formData = new FormData();
    formData.append("file", file);

    const res = await api.post("/users/avatar", formData, {
      headers: {
        "Content-Type" : "multipart/form-data",
      },
      withCredentials: true,
    });
    return res.data;
  },
  changePassword: async (data: ChangePasswordRequest) : Promise<ApiResponse<void>> => {
    const res = await api.put("/users/changePassword", data);
    return res.data;
  },
    forgotPassword: async (email: string): Promise<ApiResponse<string>> => {
    const res = await api.post<ApiResponse<string>>(
      "/auth/forgot-password",
      { email },
      { withCredentials: true },
    );
    return res.data;
  },
  resetPassword: async (payload: {
    email: string;
    otp: string;
    newPassword: string;
  }): Promise<ApiResponse<string>> => {
    const res = await api.post<ApiResponse<string>>(
      "/auth/reset-password",
      payload,
      { withCredentials: true },
    );
    return res.data;
  },
    verifyResetOtp: async (email: string, otp: string): Promise<ApiResponse<string>> => {
    const res = await api.post<ApiResponse<string>>(
      "/auth/verify-reset-otp",
      { email, otp },
      { withCredentials: true },
    );
    return res.data;
  },
};
