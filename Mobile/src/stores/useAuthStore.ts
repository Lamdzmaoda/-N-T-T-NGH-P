import { create } from "zustand";
import { getApiUrl } from "@/config/api";
import { authService } from "@/services/authService";
import type { AuthState } from "@/types/store";
import { getErrorMessage } from "@/lib/errorHandler";
import { toast } from "@/lib/toast";
import {
  clearRefreshToken,
  getRefreshToken,
  setRefreshToken,
} from "@/lib/storage";
import type { AvatarUpload, UserUpdateRequest } from "@/types/User";

/**
 * Chặn bootstrap chạy song song (React StrictMode / mount 2 lần).
 * Nếu 2 lần refresh cùng lúc, backend rotation sẽ vô hiệu hóa token còn lại.
 */
let bootstrapPromise: Promise<void> | null = null;

export const useAuthStore = create<AuthState>((set, get) => ({
  token: null,
  user: null,
  loading: false,
  bootstrapped: false,

  setAccessToken: (accessToken) => {
    set({ token: accessToken });
  },

  clearState: () => {
    // Không reset bootstrapped: tránh bootstrap lại sau khi đăng xuất
    set({ token: null, user: null, loading: false });
  },

  signUp: async (username, password, email, phone, full_name) => {
    set({ loading: true });
    try {
      await authService.signUp(username, password, email, phone, full_name);
      toast.success("Đăng ký thành công! Hãy kiểm tra email để lấy mã OTP.");
    } catch (error) {
      console.error("Lỗi đăng ký:", error);
      toast.error(getErrorMessage(error, "Đăng ký thất bại"));
      throw error;
    } finally {
      set({ loading: false });
    }
  },

  signIn: async (username, password) => {
    set({ loading: true });
    console.log("📡 Đang đăng nhập tới:", getApiUrl());
    try {
      const res = await authService.signIn(username, password);
      const data = res.result;

      if (!data?.accessToken) {
        throw new Error("Máy chủ không trả về access token");
      }

      await setRefreshToken(data.refreshToken);
      get().setAccessToken(data.accessToken);
      await get().fetchMe();

      toast.success("Đăng nhập thành công!");
    } catch (error) {
      console.error("Lỗi đăng nhập:", error);
      // Xóa token/user tạm; refresh token vẫn giữ để bootstrap có thể phục hồi
      get().clearState();
      toast.error(getErrorMessage(error, "Đăng nhập thất bại"));
      throw error;
    } finally {
      set({ loading: false });
    }
  },

  signOut: async () => {
    try {
      const refreshToken = await getRefreshToken();
      // Backend nhận refresh token trong body (dành cho mobile)
      await authService.signOut(refreshToken ?? undefined);
    } catch (error) {
      // Logout server lỗi vẫn phải xóa phiên local
      console.warn("Đăng xuất phía server thất bại:", error);
    } finally {
      await clearRefreshToken();
      get().clearState();
      toast.success("Đăng xuất thành công!");
    }
  },

  fetchMe: async () => {
    set({ loading: true });
    try {
      const user = await authService.fetchMe();
      set({ user });
    } catch (error) {
      console.error("Lỗi lấy thông tin người dùng:", error);
      set({ user: null });
      toast.error(getErrorMessage(error, "Không thể tải thông tin người dùng"));
      throw error;
    } finally {
      set({ loading: false });
    }
  },

  bootstrap: async () => {
    if (bootstrapPromise) return bootstrapPromise;
    if (get().bootstrapped) return;

    const promise = (async () => {
      try {
        const refreshToken = await getRefreshToken();
        if (!refreshToken) return;

        const data = await authService.refresh(refreshToken);
        if (!data?.accessToken) {
          throw new Error("Máy chủ không trả về access token");
        }

        await setRefreshToken(data.refreshToken ?? refreshToken);
        get().setAccessToken(data.accessToken);

        // fetchMe lỗi mạng thì vẫn giữ token để người dùng vào app và thử lại
        try {
          await get().fetchMe();
        } catch {
          // fetchMe đã hiển thị toast
        }
      } catch (error) {
        console.warn("Không thể khôi phục phiên đăng nhập:", error);
        await clearRefreshToken();
        get().clearState();
      } finally {
        set({ bootstrapped: true });
        bootstrapPromise = null;
      }
    })();

    bootstrapPromise = promise;
    return promise;
  },

  loginWithGoogle: async (code, redirectUri) => {
    set({ loading: true });
    try {
      const res = await authService.outboundGoogleLogin(code, redirectUri);
      const data = res.result;

      if (!data?.accessToken) {
        throw new Error("Máy chủ không trả về access token");
      }

      await setRefreshToken(data.refreshToken);
      get().setAccessToken(data.accessToken);
      await get().fetchMe();

      toast.success("Đăng nhập Google thành công!");
    } catch (error) {
      console.error("Lỗi đăng nhập Google:", error);
      get().clearState();
      toast.error(getErrorMessage(error, "Đăng nhập Google thất bại"));
      throw error;
    } finally {
      set({ loading: false });
    }
  },

  loginWithFacebook: async (params) => {
    set({ loading: true });
    try {
      const res = await authService.outboundFacebookLogin(params);
      const data = res.result;

      if (!data?.accessToken) {
        throw new Error("Máy chủ không trả về access token");
      }

      await setRefreshToken(data.refreshToken);
      get().setAccessToken(data.accessToken);
      await get().fetchMe();

      toast.success("Đăng nhập Facebook thành công!");
    } catch (error) {
      console.error("Lỗi đăng nhập Facebook:", error);
      get().clearState();
      toast.error(getErrorMessage(error, "Đăng nhập Facebook thất bại"));
      throw error;
    } finally {
      set({ loading: false });
    }
  },

  verifyOtp: async (email, otp) => {
    set({ loading: true });
    try {
      const res = await authService.verifyOtp(email, otp);
      const data = res.result;

      if (!data?.accessToken) {
        throw new Error("Máy chủ không trả về access token");
      }

      await setRefreshToken(data.refreshToken);
      get().setAccessToken(data.accessToken);
      await get().fetchMe();

      toast.success("Kích hoạt tài khoản thành công!");
    } catch (error) {
      console.error("Lỗi xác thực OTP:", error);
      get().clearState();
      toast.error(
        getErrorMessage(error, "Mã OTP không chính xác hoặc đã hết hạn"),
      );
      throw error;
    } finally {
      set({ loading: false });
    }
  },

  resendOtp: async (email) => {
    try {
      await authService.resendOtp(email);
      toast.success("Đã gửi mã OTP mới tới email của bạn!");
    } catch (error) {
      console.error("Lỗi gửi lại OTP:", error);
      toast.error(getErrorMessage(error, "Không thể gửi lại mã OTP"));
      throw error;
    }
  },

  updateProfile: async (data: UserUpdateRequest) => {
    const currentUser = get().user;
    if (!currentUser?.id) {
      toast.error("Không tìm thấy thông tin người dùng");
      return;
    }

    set({ loading: true });
    try {
      const res = await authService.updateProfile(currentUser.id, data);
      const updatedUser = res.result;

      if (updatedUser) {
        set((state) => ({
          user: state.user ? { ...state.user, ...updatedUser } : updatedUser,
        }));
        toast.success("Lưu thông tin cá nhân thành công!");
      }
    } catch (error) {
      console.error("Lỗi cập nhật profile:", error);
      toast.error(getErrorMessage(error, "Cập nhật thông tin thất bại"));
      throw error;
    } finally {
      set({ loading: false });
    }
  },

  uploadAvatar: async (asset: AvatarUpload) => {
    set({ loading: true });
    try {
      const res = await authService.uploadAvatar(asset);
      const updatedUser = res.result;

      if (updatedUser) {
        set((state) => ({
          user: state.user
            ? { ...state.user, avatarUrl: updatedUser.avatarUrl }
            : updatedUser,
        }));
        toast.success("Cập nhật ảnh đại diện thành công!");
      }
    } catch (error) {
      console.error("Lỗi upload avatar:", error);
      toast.error(getErrorMessage(error, "Không thể tải ảnh đại diện lên"));
      throw error;
    } finally {
      set({ loading: false });
    }
  },

  changeUsername: async (username: string) => {
    set({ loading: true });
    try {
      const data = await authService.changeUsername(username);
      if (data?.accessToken) {
        await setRefreshToken(data.refreshToken);
        get().setAccessToken(data.accessToken);
      }
      await get().fetchMe();
      toast.success("Đổi tên đăng nhập thành công!");
      return true;
    } catch (error) {
      console.error("Lỗi đổi tên đăng nhập:", error);
      toast.error(getErrorMessage(error, "Không thể đổi tên đăng nhập"));
      return false;
    } finally {
      set({ loading: false });
    }
  },

  changeCurrency: async (currency: string) => {
    set({ loading: true });
    try {
      const updatedUser = await authService.changeCurrency(currency);
      set((state) => ({
        user: state.user ? { ...state.user, currency: updatedUser.currency } : updatedUser,
      }));
      toast.success(`Đã đổi tiền tệ sang ${updatedUser.currency}`);
      return true;
    } catch (error) {
      console.error("Lỗi đổi tiền tệ:", error);
      toast.error(getErrorMessage(error, "Không thể đổi tiền tệ"));
      return false;
    } finally {
      set({ loading: false });
    }
  },

  sendChangeEmailOtp: async (email: string) => {
    set({ loading: true });
    try {
      await authService.sendChangeEmailOtp(email);
      toast.success("Đã gửi mã OTP tới Gmail mới!");
      return true;
    } catch (error) {
      console.error("Lỗi gửi OTP đổi Gmail:", error);
      toast.error(getErrorMessage(error, "Không thể gửi mã OTP tới Gmail này"));
      return false;
    } finally {
      set({ loading: false });
    }
  },

  verifyChangeEmail: async (email: string, otp: string) => {
    set({ loading: true });
    try {
      const updatedUser = await authService.verifyChangeEmail(email, otp);
      set((state) => ({
        user: state.user ? { ...state.user, email: updatedUser.email } : updatedUser,
      }));
      toast.success("Đổi Gmail thành công!");
      return true;
    } catch (error) {
      console.error("Lỗi xác thực OTP đổi Gmail:", error);
      toast.error(getErrorMessage(error, "Mã OTP không chính xác hoặc đã hết hạn"));
      return false;
    } finally {
      set({ loading: false });
    }
  },
}));