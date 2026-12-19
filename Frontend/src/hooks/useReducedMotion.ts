import { usePreferencesStore } from "@/stores/usePreferencesStore";

export function useReducedMotion() {
  return usePreferencesStore((state) => !state.motionEnabled);
}
