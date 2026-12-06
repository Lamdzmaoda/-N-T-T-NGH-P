import { useEffect, useState, type ReactNode } from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

interface HopThoaiProps {
  mo: boolean;
  dong: () => void;
  tieuDe: string;
  moTa?: string;
  children: ReactNode;
}

/** Modal dạng bottom-sheet đúng phong cách Timo */
const HopThoai = ({ mo, dong, tieuDe, moTa, children }: HopThoaiProps) => {
  const [hien, setHien] = useState(mo);
  const [dichChuyen, setDichChuyen] = useState(false);

  useEffect(() => {
    if (mo) {
      setHien(true);
      requestAnimationFrame(() => setDichChuyen(true));
    } else {
      setDichChuyen(false);
      const timer = setTimeout(() => setHien(false), 200);
      return () => clearTimeout(timer);
    }
  }, [mo]);

  if (!hien) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center">
      <div
        className={cn(
          "absolute inset-0 bg-on-surface/25 transition-opacity duration-200",
          dichChuyen ? "opacity-100" : "opacity-0",
        )}
        onClick={dong}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={tieuDe}
        className={cn(
          "relative w-full max-w-[390px] bg-surface rounded-t-sheet shadow-[0_-6px_24px_rgba(29,26,35,0.12)] p-xl flex flex-col gap-md max-h-[88vh] overflow-y-auto transition-transform duration-200 ease-out",
          dichChuyen ? "translate-y-0" : "translate-y-full",
        )}
      >
        <div className="w-10 h-1 rounded-full bg-outline-variant mx-auto -mt-2 mb-1 shrink-0" />
        <header className="flex items-start justify-between gap-md">
          <div className="min-w-0">
            <h2 className="font-headline text-headline-md text-on-surface">{tieuDe}</h2>
            {moTa && (
              <p className="font-body text-body-sm text-on-surface-variant mt-0.5">{moTa}</p>
            )}
          </div>
          <button
            type="button"
            aria-label="Đóng"
            onClick={dong}
            className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-surface-container text-on-surface-variant shrink-0"
          >
            <X className="size-[18px]" />
          </button>
        </header>
        {children}
      </div>
    </div>
  );
};

export default HopThoai;
