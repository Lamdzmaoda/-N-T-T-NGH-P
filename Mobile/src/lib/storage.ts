import { Platform } from "react-native";
import * as SecureStore from "expo-secure-store";

const KEY = "pft_refresh_token";
const isWeb = Platform.OS === "web";

const webGet = () =>
  typeof localStorage !== "undefined" ? localStorage.getItem(KEY) : null;
const webSet = (v: string) => {
  if (typeof localStorage !== "undefined") localStorage.setItem(KEY, v);
};
const webRemove = () => {
  if (typeof localStorage !== "undefined") localStorage.removeItem(KEY);
};

export const getRefreshToken = async () =>
  isWeb ? webGet() : SecureStore.getItemAsync(KEY);

export const setRefreshToken = async (token?: string | null) => {
  if (isWeb) return token ? webSet(token) : webRemove();
  if (token) await SecureStore.setItemAsync(KEY, token);
  else await SecureStore.deleteItemAsync(KEY);
};

export const clearRefreshToken = async () => {
  if (isWeb) return webRemove();
  await SecureStore.deleteItemAsync(KEY);
};