import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface ChipLocProps {
  duocChon?: boolean;
  onClick?: () => void;
  children: ReactNode;
  className?: string;
}

/** Chip lọc dạng viên thuốc, trạng thái chọn = nền tím */
const ChipLoc = ({ duocChon = false, onClick, children, className }: ChipLocProps) => (
  <button
    type="button"
    aria-pressed={duocChon}
    onClick={onClick}
    className={cn("the-chip shrink-0 h-touch-min px-lg", duocChon && "the-chip-chon shadow-[0_6px_18px_rgba(66,0,147,0.22)]", className)}
  >
    {children}
  </button>
);

/** Bộ chuyển giai đoạn (Tuần / Tháng / Năm) — 3 nút trong 1 viên thuốc */
export const BoChuyenDoi = ({
  cacLuaChon,
  luaChon,
  doiLuaChon,
}: {
  cacLuaChon: string[];
  luaChon: string;
  doiLuaChon: (giaTri: string) => void;
}) => (
  <div className="grid grid-cols-3 p-xs bg-surface rounded-full shadow-[0_2px_10px_rgba(29,26,35,0.05)]">
    {cacLuaChon.map((lua) => (
      <button
        key={lua}
        type="button"
        onClick={() => doiLuaChon(lua)}
        className={cn(
          "min-h-touch-min rounded-full font-label text-label-md",
          luaChon === lua ? "bg-primary text-on-primary" : "text-on-surface-variant",
        )}
      >
        {lua}
      </button>
    ))}
  </div>
);

export default ChipLoc;
