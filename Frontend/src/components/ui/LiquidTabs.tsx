import type { ReactNode } from "react";
import { motion } from "motion/react";
import { cn } from "@/lib/utils";
import { usePreferencesStore } from "@/stores/usePreferencesStore";

export interface LiquidTabOption<T extends string> {
  value: T;
  label: ReactNode;
  icon?: ReactNode;
  badge?: ReactNode;
  dataTour?: string;
}

interface LiquidTabsProps<T extends string> {
  options: LiquidTabOption<T>[];
  value: T;
  onChange: (value: T) => void;
  layoutId: string;
  className?: string;
  ariaLabel?: string;
  dataTour?: string;
}

export function LiquidTabs<T extends string>({
  options,
  value,
  onChange,
  layoutId,
  className,
  ariaLabel,
  dataTour,
}: LiquidTabsProps<T>) {
  const motionEnabled = usePreferencesStore((s) => s.motionEnabled);

  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      data-tour={dataTour}
      className={cn(
        "inline-flex flex-wrap items-center gap-1 rounded-xl border border-border bg-muted/60 p-1",
        className
      )}
    >
      {options.map((option) => {
        const active = option.value === value;
        return (
            <button
            key={option.value}
            type="button"
            role="tab"
            data-tour={option.dataTour}
            aria-selected={active}
            onClick={() => onChange(option.value)}
            className={cn(
              "relative inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-ring",
              active
                ? "text-foreground"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            {active && (
              <motion.span
                layoutId={layoutId}
                transition={
                  motionEnabled
                    ? { type: "spring", stiffness: 420, damping: 32, mass: 0.7 }
                    : { duration: 0 }
                }
                className="absolute inset-0 rounded-lg border border-border/70 bg-card shadow-xs"
              />
            )}
            <span className="relative z-10 inline-flex items-center gap-1.5">
              {option.icon}
              <span>{option.label}</span>
              {option.badge}
            </span>
          </button>
        );
      })}
    </div>
  );
}
