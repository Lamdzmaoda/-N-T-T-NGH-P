import { useAuthStore } from "@/stores/useAuthStore";
import axios from "axios";

const BASE_URL =
  import.meta.env.MODE === "development" ? "http://localhost:8080/api" : "/api";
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

    originalRequest._retryCount = originalRequest._retryCount || 0;
    const status = error.response?.status;
    if ((status === 401 || status === 403) && originalRequest._retryCount < 4) {
      originalRequest._retryCount += 1;
      try {
        const res = await axios.post(
          `${BASE_URL}/auth/refresh`,
          {},
          { withCredentials: true },
        );
        if (changedAccount(originalRequest)) return Promise.reject(error);
        const newAccessToken = res.data.result?.accessToken;

        if (newAccessToken) {
          useAuthStore.getState().setAccessToken(newAccessToken);
          originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;
          return api(originalRequest);
        }
      } catch (error) {
        if (changedAccount(originalRequest)) return Promise.reject(error);
        useAuthStore.getState().clearState();
        window.location.href = "/signin"; // Chuyển về login ngay, chấm dứt vòng lặp!
        return Promise.reject(error);
      }
    }

    return Promise.reject(error);
  },
);

export default api;
