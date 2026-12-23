// Mobile/src/lib/axios.ts
import axios from "axios";
import { useAuthStore } from "@/stores/useAuthStore";
import { clearRefreshToken, getRefreshToken, setRefreshToken } from "@/lib/storage";

import { ensureServerUrlLoaded, getApiUrl } from "@/config/api";
const api = axios.create({
  baseURL: getApiUrl(),
  timeout: 30000,
});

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
    if (!original || original._retry || original.url?.startsWith("/auth/") || !original.headers?.Authorization) {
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

        if (!data?.accessToken || !data?.refreshToken) throw new Error("Invalid refresh response");
        await setRefreshToken(data.refreshToken);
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
      if (axios.isAxiosError(e) && [401, 403].includes(e.response?.status ?? 0)) {
        await clearRefreshToken();
        useAuthStore.getState().clearState();
      }
      return Promise.reject(e);
    }
  }
);

export default api;