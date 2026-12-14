import { usePreferencesStore } from "@/stores/usePreferencesStore";
import { useEffect, useState } from "react";

const QUERY = "(prefers-reduced-motion: reduce)";
const FORCE_KEY = "moniq:force-motion";

function isForced() {
  try {
    return window.localStorage.getItem(FORCE_KEY) === "1";
  } catch {
    return false;
  }
}

function shouldReduce() {
  if (typeof window === "undefined") return false;
  return !isForced() && window.matchMedia(QUERY).matches;
}

/**
 * Theo dõi cài đặt "giảm chuyển động" của hệ điều hành.
 * Cờ demo `localStorage["moniq:force-motion"] = "1"` cho phép bật lại
 * toàn bộ animation để trình diễn; mặc định vẫn tôn trọng OS.
 */
export function useReducedMotion() {
  const [reduced, setReduced] = useState(shouldReduce);
  const motionEnabled = usePreferencesStore((s) => s.motionEnabled);
  const [osReduced, setOsReduced] = useState(() =>
    typeof window !== "undefined" ? window.matchMedia(QUERY).matches : false
  );

  useEffect(() => {
    const mql = window.matchMedia(QUERY);
    const onChange = () => setOsReduced(mql.matches);
    mql.addEventListener("change", onChange);
    return () => mql.removeEventListener("change", onChange);
  }, []);

  if (!motionEnabled) return true;
  return document.documentElement.dataset.motion === "force" ? false : osReduced;

  useEffect(() => {
    const mql = window.matchMedia(QUERY);
    const sync = () => {
      const forced = isForced();
      if (forced) {
        document.documentElement.dataset.motion = "force";
      } else {
        delete document.documentElement.dataset.motion;
      }
      setReduced(!forced && mql.matches);
    };
    sync();
    mql.addEventListener("change", sync);
    window.addEventListener("storage", sync);
    return () => {
      mql.removeEventListener("change", sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  return reduced;
}