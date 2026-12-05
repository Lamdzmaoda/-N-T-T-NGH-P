import { useRef, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
import {
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from "motion/react";

type FloatingCardProps = {
  children: ReactNode;
  className?: string;
  maxTilt?: number;
  lift?: number;
};

const SPRING = { stiffness: 260, damping: 22, mass: 0.6 };

export function FloatingCard({
  children,
  className,
  maxTilt = 7,
  lift = 6,
}: FloatingCardProps) {
  const ref = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();

  const pointerX = useMotionValue(0);
  const pointerY = useMotionValue(0);
  const rotateX = useSpring(
    useTransform(pointerY, [-0.5, 0.5], [maxTilt, -maxTilt]),
    SPRING,
  );
  const rotateY = useSpring(
    useTransform(pointerX, [-0.5, 0.5], [-maxTilt, maxTilt]),
    SPRING,
  );

  const handlePointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (reduced || event.pointerType === "touch") return;
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    pointerX.set((event.clientX - rect.left) / rect.width - 0.5);
    pointerY.set((event.clientY - rect.top) / rect.height - 0.5);
    el.style.setProperty("--mx", `${event.clientX - rect.left}px`);
    el.style.setProperty("--my", `${event.clientY - rect.top}px`);
  };

  const resetTilt = () => {
    pointerX.set(0);
    pointerY.set(0);
  };

  return (
    <motion.div
      ref={ref}
      className={`floating-card ${className ?? ""}`}
      style={{
        rotateX: reduced ? 0 : rotateX,
        rotateY: reduced ? 0 : rotateY,
        transformPerspective: 900,
      }}
      whileHover={reduced ? undefined : { y: -lift }}
      transition={{ type: "spring", stiffness: 260, damping: 22 }}
      onPointerMove={handlePointerMove}
      onPointerLeave={resetTilt}
    >
      {children}
      <span className="floating-card__glare" aria-hidden="true" />
    </motion.div>
  );
}