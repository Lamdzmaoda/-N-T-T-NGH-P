import { BASE_URL } from "@/lib/apiConfig";
import { useAuthStore } from "@/stores/useAuthStore";
import { refreshSession } from "./session";
import axios from "axios";


const api = axios.create({
  baseURL: BASE_URL,
  withCredentials: true,
});

// Ignore late responses from the previous account, including failed requests
// that would otherwise trigger a refresh under a different session.
const owners = new WeakMap<object, string | undefined>();
function changedAccount(config: object) {
  return owners.has(config) && owners.get(config) !== useAuthStore.getState().user?.id;
}

api.interceptors.request.use((config) => {
  const { token, user } = useAuthStore.getState();
  owners.set(config, user?.id);

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
}, undefined, { synchronous: true });

api.interceptors.response.use(
  (res) => {
    if (changedAccount(res.config)) throw new axios.CanceledError("Account changed");
    return res;
  },
  async (error) => {
    if (!error.config || changedAccount(error.config)) {
      return Promise.reject(error);
    }
    const originalRequest = error.config;
    if (
      originalRequest.url === "/auth/logout" ||
      originalRequest.url?.includes("/auth/token") ||
      originalRequest.url?.includes("/auth/refresh")
    ) {
      return Promise.reject(error);
    }

    const { token } = useAuthStore.getState();
    if (error.response?.status === 401 && token && !originalRequest._retried) {
      originalRequest._retried = true;
      try {
        const newAccessToken = originalRequest.headers.Authorization === `Bearer ${token}`
          ? await refreshSession(token)
          : token;
        if (changedAccount(originalRequest) || !useAuthStore.getState().token) return Promise.reject(error);
        if (newAccessToken) {
          useAuthStore.getState().setAccessToken(newAccessToken);
          originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;
          return api(originalRequest);
        }
      } catch (error) {
        if (changedAccount(originalRequest)) return Promise.reject(error);
        if (useAuthStore.getState().token === token && axios.isAxiosError(error)
          && [401, 403].includes(error.response?.status ?? 0)) {
          useAuthStore.getState().clearState();
        }
        return Promise.reject(error);
      }
    }

    return Promise.reject(error);
  },
);

export default api;
