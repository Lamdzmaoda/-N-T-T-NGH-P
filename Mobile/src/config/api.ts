import { Platform } from "react-native";

const fallback = Platform.select({
  android: "http://10.0.2.2:8083/api", // Android emulator
  ios: "http://localhost:8083/api",   // iOS simulator
  default: "http://localhost:8083/api",
});

export const API_URL = process.env.EXPO_PUBLIC_API_URL ?? fallback!;