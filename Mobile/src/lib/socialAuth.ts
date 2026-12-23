import { ensureServerUrlLoaded, getApiUrl } from "@/config/api";
import * as Linking from "expo-linking";
import * as WebBrowser from "expo-web-browser";

WebBrowser.maybeCompleteAuthSession();

const DEFAULT_GOOGLE_CLIENT_ID =
  "439501246780-4ivum8o87k04h63qciepbec81p12ljn8.apps.googleusercontent.com";

export interface GoogleOAuthResult {
  code: string;
  redirectUri: string;
}

export interface FacebookOAuthResult {
  accessToken?: string;
  code?: string;
  redirectUri: string;
}

function parseCallbackParams(url: string): Record<string, string> {
  const result: Record<string, string> = {};
  const queryStart = url.indexOf("?");
  const hashStart = url.indexOf("#");

  const segments: string[] = [];
  if (queryStart !== -1) {
    const queryEnd = hashStart !== -1 && hashStart > queryStart ? hashStart : url.length;
    segments.push(url.slice(queryStart + 1, queryEnd));
  }
  if (hashStart !== -1) {
    segments.push(url.slice(hashStart + 1));
  }

  for (const segment of segments) {
    for (const pair of segment.split("&")) {
      if (!pair) continue;
      const eq = pair.indexOf("=");
      const key = eq === -1 ? pair : pair.slice(0, eq);
      const val = eq === -1 ? "" : pair.slice(eq + 1);
      if (key) {
        result[decodeURIComponent(key)] = decodeURIComponent(val.replace(/\+/g, " "));
      }
    }
  }
  return result;
}

function encodeQuery(params: Record<string, string>): string {
  return Object.entries(params)
    .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`)
    .join("&");
}

export async function signInWithGoogleOAuth(): Promise<GoogleOAuthResult | null> {
  const clientId =
    process.env.EXPO_PUBLIC_GOOGLE_CLIENT_ID || DEFAULT_GOOGLE_CLIENT_ID;
  const appReturnUrl = Linking.createURL("oauth2/callback");

  await ensureServerUrlLoaded();
  const apiBase = getApiUrl();
  // Google Web Client ID chỉ chấp nhận redirect_uri HTTPS hợp lệ (không nhận exp:// hay mobile://).
  // Backend nhận code ở URL HTTPS này rồi chuyển hướng ngược lại appReturnUrl.
  const redirectUri =
    process.env.EXPO_PUBLIC_GOOGLE_REDIRECT_URI ||
    `${apiBase}/auth/outbound/google/mobile-callback`;

  const authUrl = `https://accounts.google.com/o/oauth2/v2/auth?${encodeQuery({
    client_id: clientId,
    redirect_uri: redirectUri,
    response_type: "code",
    scope: "openid email profile",
    access_type: "offline",
    prompt: "select_account",
    state: appReturnUrl,
  })}`;

  const response = await WebBrowser.openAuthSessionAsync(authUrl, appReturnUrl);
  if (response.type !== "success" || !response.url) {
    return null;
  }

  const params = parseCallbackParams(response.url);
  if (params.error) {
    throw new Error(params.error_description || "Đăng nhập Google bị từ chối.");
  }
  if (!params.code) {
    throw new Error("Không nhận được mã xác thực từ Google.");
  }

  return { code: params.code, redirectUri };
}

export async function signInWithFacebookOAuth(): Promise<FacebookOAuthResult | null> {
  const appId = process.env.EXPO_PUBLIC_FACEBOOK_APP_ID?.trim();
  if (!appId) {
    throw new Error(
      "Chưa cấu hình EXPO_PUBLIC_FACEBOOK_APP_ID trong file Mobile/.env.",
    );
  }

  const redirectUri =
    process.env.EXPO_PUBLIC_FACEBOOK_REDIRECT_URI ||
    Linking.createURL("oauth2/facebook");

  // Dùng response_type=token để nhận access_token trực tiếp trên Mobile,
  // Backend vẫn hỗ trợ cả code lẫn accessToken.
  const authUrl = `https://www.facebook.com/v20.0/dialog/oauth?${encodeQuery({
    client_id: appId,
    redirect_uri: redirectUri,
    response_type: "token",
    scope: "public_profile,email",
  })}`;

  const response = await WebBrowser.openAuthSessionAsync(authUrl, redirectUri);
  if (response.type !== "success" || !response.url) {
    return null;
  }

  const params = parseCallbackParams(response.url);
  if (params.error) {
    throw new Error(
      params.error_description || params.error_message || "Đăng nhập Facebook bị từ chối.",
    );
  }
  if (params.access_token) {
    return { accessToken: params.access_token, redirectUri };
  }
  if (params.code) {
    return { code: params.code, redirectUri };
  }

  throw new Error("Không nhận được mã xác thực từ Facebook.");
}
