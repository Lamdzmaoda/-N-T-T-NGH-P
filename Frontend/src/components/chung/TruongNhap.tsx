import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface TruongNhapProps {
  nhan: string;
  loi?: string;
  batBuoc?: boolean;
  children: ReactNode;
  className?: string;
}

/** Nhóm label + ô nhập theo chuẩn Timo */
export const Truong = ({ nhan, loi, batBuoc, children, className }: TruongNhapProps) => (
  <div className={cn("flex flex-col gap-xs", className)}>
    <label className="font-label text-label-md text-on-surface-variant">
      {nhan} {batBuoc && <span className="text-error">*</span>}
    </label>
    {children}
    {loi && <p className="font-body text-body-sm text-error">{loi}</p>}
  </div>
);

export const lopNhap = "the-input placeholder:text-outline";
