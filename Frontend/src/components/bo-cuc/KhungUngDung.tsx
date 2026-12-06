import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface KhungUngDungProps {
  children: ReactNode;
  className?: string;
}

/** Khung mobile 390px căn giữa, chừa chỗ cho thanh tab dưới */
const KhungUngDung = ({ children, className }: KhungUngDungProps) => {
  return (
    <div
      className={cn(
        "min-h-screen w-full max-w-[390px] mx-auto bg-background flex flex-col pb-[92px]",
        className,
      )}
    >
      {children}
    </div>
  );
};

export default KhungUngDung;
