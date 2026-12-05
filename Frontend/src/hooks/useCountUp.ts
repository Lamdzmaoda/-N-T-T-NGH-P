import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "./useReducedMotion";

const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3);

/**
 * Chạy số từ giá trị đang hiển thị tới giá trị mới bằng requestAnimationFrame.
 *
 * - Chỉ chạy lại khi `value` thật sự đổi, không chạy theo mỗi lần re-render.
 * - Đổi giá trị giữa lúc đang chạy thì nối tiếp từ khung hình cuối, không giật về 0.
 * - Tôn trọng prefers-reduced-motion: nhảy thẳng tới giá trị cuối.
 */
export function useCountUp(value: number, duration = 700, delay = 0) {
  const reduced = useReducedMotion();
  const [display, setDisplay] = useState(reduced ? value : 0);
  const fromRef = useRef(reduced ? value : 0);

  useEffect(() => {
    if (reduced) {
      fromRef.current = value;
      setDisplay(value);
      return;
    }

    const from = fromRef.current;
    if (from === value) return;

    let frame = 0;
    const timer = window.setTimeout(() => {
      const start = performance.now();
      const tick = (now: number) => {
        const progress = Math.min(1, (now - start) / duration);
        const next = from + (value - from) * easeOutCubic(progress);
        fromRef.current = next;
        setDisplay(next);
        if (progress < 1) frame = requestAnimationFrame(tick);
      };
      frame = requestAnimationFrame(tick);
    }, delay);

    return () => {
      window.clearTimeout(timer);
      cancelAnimationFrame(frame);
    };
  }, [value, duration, delay, reduced]);

  return display;
}