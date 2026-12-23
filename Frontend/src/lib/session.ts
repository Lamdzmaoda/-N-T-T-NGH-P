import axios from "axios";
import { BASE_URL } from "./apiConfig";

const key = "moniq:has-session";

export function hasSessionHint() {
  try {
    return localStorage.getItem(key) === "1";
  } catch {
    return false;
  }
}

export function rememberSession(active: boolean) {
  try {
    if (active) localStorage.setItem(key, "1");
    else localStorage.removeItem(key);
  } catch {
    // Storage may be disabled. Keep the access token in memory only.
  }
}

const pending = new Map<string | null, Promise<string>>();

export function refreshSession(previous: string | null = null) {
  const active = pending.get(previous);
  if (active) return active;
  const request = axios.post(`${BASE_URL}/auth/refresh`, {}, { withCredentials: true })
    .then(({ data }) => {
      const token = data?.result?.accessToken;
      if (typeof token !== "string" || !token) throw new Error("Thiếu access token");
      return token;
    })
    .finally(() => pending.delete(previous));
  pending.set(previous, request);
  return request;
}
