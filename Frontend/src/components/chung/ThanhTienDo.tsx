import { cn } from "@/lib/utils";

interface ThanhTienDoProps {
  phanTram: number;
  lopMau?: string;
  lopNen?: string;
  className?: string;
}

/** Thanh tiến độ bo tròn, phanTram 0-100+ */
const ThanhTienDo = ({
  phanTram,
  lopMau = "bg-primary",
  lopNen = "bg-surface-container",
  className,
}: ThanhTienDoProps) => {
  const rong = Math.min(Math.max(phanTram, 0), 100);
  return (
    <div className={cn("w-full h-2 rounded-full overflow-hidden", lopNen, className)}>
      <div className={cn("h-full rounded-full transition-all", lopMau)} style={{ width: `${rong}%` }} />
    </div>
  );
};

export default ThanhTienDo;
