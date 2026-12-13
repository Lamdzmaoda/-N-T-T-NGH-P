import AsyncStorage from "@react-native-async-storage/async-storage";
import { Platform } from "react-native";

const fallback = Platform.select({
  android: "http://127.0.0.1:8083/api", // Android emulator
  ios: "http://localhost:8083/api", // iOS simulator
  default: "http://localhost:8083/api",
});

/** Địa chỉ máy chủ nhúng lúc build (lấy từ EXPO_PUBLIC_API_URL trong .env). */
export const DEFAULT_API_URL = process.env.EXPO_PUBLIC_API_URL ?? fallback!;

/** Giữ tương thích cho code cũ đang import `API_URL` (chỉ là giá trị mặc định). */
export const API_URL = DEFAULT_API_URL;

const STORAGE_KEY = "pft_server_url";

/** URL người dùng tự nhập (null = đang dùng giá trị mặc định lúc build). */
let currentUrl: string | null = null;
let loadPromise: Promise<string> | null = null;

/**
 * Chuẩn hoá chuỗi người dùng nhập thành URL đầy đủ dạng `http(s)://host:port/api`.
 * Chấp nhận: `192.168.1.104`, `192.168.1.104:8083`, `http://192.168.1.104:8083/api`...
 * Trả về null nếu không hợp lệ.
 */
export function normalizeServerUrl(input: string): string | null {
  let raw = input.trim().replace(/\s+/g, "");
  if (!raw) return null;

  if (!/^https?:\/\//i.test(raw)) raw = `http://${raw}`;
  raw = raw.replace(/\/+$/, "");
  if (!/\/api$/i.test(raw)) raw = `${raw}/api`;

  // Không dùng `new URL` vì polyfill của React Native không đầy đủ.
  const valid = /^https?:\/\/[^\s/?#]+(:\d{1,5})?\/api$/i.test(raw);
  return valid ? raw : null;
}

/** URL đang dùng thực tế: ưu tiên cấu hình người dùng, sau đó tới giá trị build-time. */
export function getApiUrl(): string {
  return currentUrl ?? DEFAULT_API_URL;
}

/** Phần host:port để hiển thị cho người dùng (không kèm /api). */
export function getServerHost(): string {
  return getApiUrl()
    .replace(/^https?:\/\//i, "")
    .replace(/\/api\/?$/i, "");
}

/** Đã đổi sang máy chủ khác giá trị mặc định chưa? */
export function isCustomServer(): boolean {
  return currentUrl !== null;
}

/** Nạp cấu hình đã lưu từ bộ nhớ máy. */
export async function loadServerUrl(): Promise<string> {
  try {
    const saved = await AsyncStorage.getItem(STORAGE_KEY);
    if (saved) {
      const normalized = normalizeServerUrl(saved);
      // Bỏ qua link trycloudflare tạm đã hết hạn nếu bản build hiện tại dùng địa chỉ mới
      const isStaleTunnel =
        normalized?.includes("trycloudflare.com") &&
        !DEFAULT_API_URL.includes("trycloudflare.com");
      if (isStaleTunnel) {
        await AsyncStorage.removeItem(STORAGE_KEY);
      } else if (normalized) {
        currentUrl = normalized;
      }
    }
  } catch {
    // Không đọc được bộ nhớ thì dùng giá trị mặc định, không chặn app khởi động.
  }
  return getApiUrl();
}

/**
 * Chỉ nạp cấu hình một lần duy nhất, dùng chung cho toàn app.
 * Axios sẽ await hàm này trước mọi request.
 */
export function ensureServerUrlLoaded(): Promise<string> {
  loadPromise ??= loadServerUrl();
  return loadPromise;
}

/** Lưu địa chỉ máy chủ mới. Ném lỗi nếu chuỗi không hợp lệ. */
export async function setServerUrl(input: string): Promise<string> {
  const normalized = normalizeServerUrl(input);
  if (!normalized) {
    throw new Error(
      "Địa chỉ không hợp lệ. Ví dụ đúng: 192.168.1.104:8083",
    );
  }
  currentUrl = normalized;
  try {
    await AsyncStorage.setItem(STORAGE_KEY, normalized);
  } catch {
    // Vẫn dùng được trong phiên hiện tại dù không ghi được vào bộ nhớ.
  }
  return normalized;
}

/** Xoá cấu hình, quay về địa chỉ mặc định lúc build. */
export async function resetServerUrl(): Promise<string> {
  currentUrl = null;
  try {
    await AsyncStorage.removeItem(STORAGE_KEY);
  } catch {
    // Bỏ qua.
  }
  return DEFAULT_API_URL;
}
