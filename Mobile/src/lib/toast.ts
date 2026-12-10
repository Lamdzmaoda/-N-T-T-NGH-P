import Toast from "react-native-toast-message";

type Opts = { description?: string; duration?: number };

export const toast = {
  success: (title: string, o?: Opts) =>
    Toast.show({ type: "success", text1: title, text2: o?.description, visibilityTime: o?.duration }),
  error: (title: string, o?: Opts) =>
    Toast.show({ type: "error", text1: title, text2: o?.description, visibilityTime: o?.duration }),
  info: (title: string, o?: Opts) =>
    Toast.show({ type: "info", text1: title, text2: o?.description, visibilityTime: o?.duration }),
  warning: (title: string, o?: Opts) =>
    Toast.show({ type: "warning", text1: title, text2: o?.description, visibilityTime: o?.duration }),
};