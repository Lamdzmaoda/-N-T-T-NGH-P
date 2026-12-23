export const BASE_URL = (import.meta.env.VITE_API_URL?.trim() ||
  (import.meta.env.DEV ? "http://localhost:8080/api" : "/api")).replace(/\/+$/, "");
