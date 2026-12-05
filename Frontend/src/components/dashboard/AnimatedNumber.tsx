import { useCountUp } from "@/hooks/useCountUp";

type AnimatedNumberProps = {
  value: number;
  format: (value: number) => string;
  duration?: number;
  delay?: number;
  className?: string;
};

export function AnimatedNumber({
  value,
  format,
  duration = 700,
  delay = 0,
  className,
}: AnimatedNumberProps) {
  const display = useCountUp(value, duration, delay);

  return (
    <span className={className}>
      {format(Math.round(display))}
    </span>
  );
}
