// Mobile/src/lib/axios.ts
import axios from "axios";
import { useAuthStore } from "@/stores/useAuthStore";
import { clearRefreshToken, getRefreshToken, setRefreshToken } from "@/lib/storage";

// baseURL lấy trực tiếp từ EXPO_PUBLIC_API_URL trong Mobile/.env.
const api = axios.create({
  baseURL: process.env.EXPO_PUBLIC_API_URL,
  timeout: 30000,
});

api.interceptors.request.use(async (config) => {
  const token = useAuthStore.getState().token;
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

let refreshing: Promise<string | null> | null = null;

api.interceptors.response.use(
  (res) => res,
  async (error) => {
    const original = error.config;
    if (!original || original._retry || original.url?.includes("/auth/refresh")) {
      return Promise.reject(error);
    }
    if (error.response?.status !== 401) return Promise.reject(error);

    original._retry = true;
    try {
      refreshing ??= (async () => {
        const refreshToken = await getRefreshToken();
        if (!refreshToken) return null;

        const res = await axios.post(`${process.env.EXPO_PUBLIC_API_URL}/auth/refresh`, { token: refreshToken });
        const data = res.data.result;

        await setRefreshToken(data?.refreshToken);
        useAuthStore.getState().setAccessToken(data?.accessToken);
        return data?.accessToken ?? null;
      })();

      const newToken = await refreshing;
      refreshing = null;
      if (!newToken) throw error;

      original.headers.Authorization = `Bearer ${newToken}`;
      return api(original);
    } catch (e) {
      refreshing = null;
      await clearRefreshToken();
      useAuthStore.getState().clearState();
      return Promise.reject(e);
    }
  }
);

export default api;