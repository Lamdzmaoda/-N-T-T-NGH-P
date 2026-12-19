import { create } from "zustand";

export type ThemeMode = "light" | "dark" | "system";

const THEME_KEY = "moniq:theme";
const MOTION_KEY = "moniq:motion-enabled";

function readInitialTheme(): ThemeMode {
  try {
    const raw = window.localStorage.getItem(THEME_KEY);
    if (raw === "light" || raw === "dark" || raw === "system") return raw;
  } catch {
    // ignore
  }
  return "light";
}

function readInitialMotion(): boolean {
  try {
    const raw = window.localStorage.getItem(MOTION_KEY);
    if (raw === "0") return false;
    if (raw === "1") return true;
  } catch {
    // ignore
  }
  return typeof window === "undefined" || !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function applyPreferencesToDom(theme: ThemeMode, motionEnabled: boolean) {
  if (typeof document === "undefined") return;
  const root = document.documentElement;

  const prefersDark =
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-color-scheme: dark)").matches;
  const isDark = theme === "dark" || (theme === "system" && prefersDark);
  root.classList.toggle("dark", isDark);

  if (motionEnabled) {
    root.dataset.motion = "force";
  } else {
    root.dataset.motion = "off";
  }
}

interface PreferencesState {
  theme: ThemeMode;
  motionEnabled: boolean;
  setTheme: (theme: ThemeMode) => void;
  setMotionEnabled: (enabled: boolean) => void;
}

export const usePreferencesStore = create<PreferencesState>((set, get) => ({
  theme: readInitialTheme(),
  motionEnabled: readInitialMotion(),

  setTheme: (theme) => {
    try {
      window.localStorage.setItem(THEME_KEY, theme);
    } catch {
      // ignore
    }
    applyPreferencesToDom(theme, get().motionEnabled);
    set({ theme });
  },

  setMotionEnabled: (motionEnabled) => {
    try {
      window.localStorage.setItem(MOTION_KEY, motionEnabled ? "1" : "0");
    } catch {
      // ignore
    }
    applyPreferencesToDom(get().theme, motionEnabled);
    set({ motionEnabled });
  },
}));

export function initPreferences() {
  const { theme, motionEnabled } = usePreferencesStore.getState();
  applyPreferencesToDom(theme, motionEnabled);

  if (typeof window !== "undefined") {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    reduced.addEventListener("change", () => {
      const current = usePreferencesStore.getState();
      const enabled = readInitialMotion();
      if (enabled !== current.motionEnabled) {
        applyPreferencesToDom(current.theme, enabled);
        usePreferencesStore.setState({ motionEnabled: enabled });
      }
    });
    const mql = window.matchMedia("(prefers-color-scheme: dark)");
    mql.addEventListener("change", () => {
      const current = usePreferencesStore.getState();
      if (current.theme === "system") {
        applyPreferencesToDom("system", current.motionEnabled);
      }
    });
  }
}