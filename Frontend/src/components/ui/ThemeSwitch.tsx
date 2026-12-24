import { AnimatePresence, motion } from "motion/react";
import { Moon, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";
import { usePreferencesStore } from "@/stores/usePreferencesStore";

export function ThemeSwitch() {
  const { theme, motionEnabled, setTheme } = usePreferencesStore();
  const isDark =
    theme === "dark" ||
    (theme === "system" &&
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-color-scheme: dark)").matches);

  const handleToggle = (e: React.MouseEvent<HTMLButtonElement>) => {
    const next = isDark ? "light" : "dark";
    const doc = document as Document & {
      startViewTransition?: (cb: () => void) => { ready: Promise<void> };
    };

    if (!motionEnabled || !doc.startViewTransition) {
      setTheme(next);
      return;
    }

    const x = e.clientX;
    const y = e.clientY;
    const maxRadius = Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y)
    );

    const transition = doc.startViewTransition(() => {
      setTheme(next);
    });

    transition.ready
      .then(() => {
        document.documentElement.animate(
          {
            clipPath: [
              `circle(0px at ${x}px ${y}px)`,
              `circle(${maxRadius}px at ${x}px ${y}px)`,
            ],
          },
          {
            duration: 420,
            easing: "cubic-bezier(0.22, 1, 0.36, 1)",
            pseudoElement: "::view-transition-new(root)",
          }
        );
      })
      .catch(() => {
        // Ignore aborted view transitions
      });
  };

  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      onClick={handleToggle}
      aria-label={isDark ? "Chuyển sang giao diện sáng" : "Chuyển sang giao diện tối"}
      title={isDark ? "Chuyển sang giao diện sáng" : "Chuyển sang giao diện tối"}
      className="relative size-9 overflow-hidden rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground"
    >
      <AnimatePresence mode="wait" initial={false}>
        {isDark ? (
          <motion.span
            key="moon"
            initial={motionEnabled ? { rotate: -60, scale: 0.4, opacity: 0 } : false}
            animate={{ rotate: 0, scale: 1, opacity: 1 }}
            exit={motionEnabled ? { rotate: 60, scale: 0.4, opacity: 0 } : undefined}
            transition={{ type: "spring", stiffness: 360, damping: 22 }}
            className="flex items-center justify-center"
          >
            <Moon className="size-4" aria-hidden="true" />
          </motion.span>
        ) : (
          <motion.span
            key="sun"
            initial={motionEnabled ? { rotate: 60, scale: 0.4, opacity: 0 } : false}
            animate={{ rotate: 0, scale: 1, opacity: 1 }}
            exit={motionEnabled ? { rotate: -60, scale: 0.4, opacity: 0 } : undefined}
            transition={{ type: "spring", stiffness: 360, damping: 22 }}
            className="flex items-center justify-center"
          >
            <Sun className="size-4" aria-hidden="true" />
          </motion.span>
        )}
      </AnimatePresence>
    </Button>
  );
}
