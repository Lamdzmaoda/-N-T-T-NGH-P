// Mobile/src/lib/axios.ts
import axios from "axios";
import { ensureServerUrlLoaded, getApiUrl } from "@/config/api";
import { useAuthStore } from "@/stores/useAuthStore";
import { clearRefreshToken, getRefreshToken, setRefreshToken } from "@/lib/storage";

// baseURL được gán lại ở interceptor để phản ánh địa chỉ máy chủ người dùng đã đổi.
const api = axios.create({ baseURL: getApiUrl(), timeout: 15000 });

api.interceptors.request.use(async (config) => {
  await ensureServerUrlLoaded();
  config.baseURL = getApiUrl();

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

        const res = await axios.post(`${getApiUrl()}/auth/refresh`, { token: refreshToken });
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