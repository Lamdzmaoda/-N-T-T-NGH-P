/**
 * Cấu hình địa chỉ backend dùng chung cho toàn bộ web app.
 *
 * - Chạy dev (vite): gọi thẳng backend local ở cổng 8083 (giữ nguyên cổng cũ).
 * - Chạy production trên Vercel: REST gọi `/api` (same-origin) rồi Vercel
 *   rewrite sang backend Render (xem `vercel.json`) nhờ vậy không vướng CORS.
 * - WebSocket không thể đi qua rewrite của Vercel nên phải nối thẳng tới Render.
 *
 * Có thể ghi đè khi cần bằng biến môi trường lúc build:
 *   VITE_API_URL=https://n-t-t-ngh-p-2.onrender.com/api
 *   VITE_WS_URL=wss://n-t-t-ngh-p-2.onrender.com/api/ws-native
 */

/** Backend chạy trên máy khi dev (giữ nguyên cổng 8083). */
const DEV_API_URL = "http://localhost:8083/api";

/** Backend công khai: dùng cho WebSocket ở production vì Vercel không proxy WS. */
const PROD_WS_URL = "wss://moniq.id.vn/api/ws-native";

const trimSlash = (url: string) => url.replace(/\/+$/, "");

/** Địa chỉ REST API gốc (có `/api`). */
export const API_BASE_URL: string = trimSlash(
  import.meta.env.VITE_API_URL ??
    (import.meta.env.MODE === "development" ? DEV_API_URL : "/api"),
);

/** Đổi `http(s)://host/api` thành `ws(s)://host/api/ws-native`. */
function toWsUrl(apiUrl: string): string {
  const base = trimSlash(apiUrl).replace(/\/api$/i, "");
  return `${base.replace(/^http/i, "ws")}/api/ws-native`;
}

/** Địa chỉ WebSocket STOMP (`/api/ws-native`). */
export const WS_URL: string =
  import.meta.env.VITE_WS_URL ??
  (API_BASE_URL.startsWith("/") ? PROD_WS_URL : toWsUrl(API_BASE_URL));
