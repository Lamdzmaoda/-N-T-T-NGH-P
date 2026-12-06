import { LayoutDashboard, Wallet, ArrowLeftRight, BarChart3, CircleUserRound } from "lucide-react";
import { NavLink } from "react-router";
import { cn } from "@/lib/utils";

const CAC_TAB = [
  { den: "/", nhan: "Tổng quan", icon: LayoutDashboard },
  { den: "/wallets", nhan: "Ví", icon: Wallet },
  { den: "/transactions", nhan: "Giao dịch", icon: ArrowLeftRight },
  { den: "/bao-cao", nhan: "Báo cáo", icon: BarChart3 },
  { den: "/toi", nhan: "Tôi", icon: CircleUserRound },
];

/** Thanh tab điều hướng dưới cùng (5 tab gốc của Timo) */
const ThanhTabDuoi = () => {
  return (
    <nav
      aria-label="Điều hướng chính"
      className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[390px] z-30 bg-surface rounded-t-sheet shadow-[0_-6px_24px_rgba(29,26,35,0.06)] px-sm pt-sm pb-md grid grid-cols-5 items-center"
    >
      {CAC_TAB.map(({ den, nhan, icon: Icon }) => (
        <NavLink
          key={den}
          to={den}
          end={den === "/"}
          className={({ isActive }) =>
            cn(
              "flex flex-col items-center gap-xs text-on-surface-variant min-h-touch-min justify-center",
              isActive && "text-primary",
            )
          }
        >
          {({ isActive }) => (
            <>
              <Icon
                className="size-[22px]"
                strokeWidth={isActive ? 2.5 : 2}
                fill={isActive ? "currentColor" : "none"}
              />
              <span className="font-label text-label-sm">{nhan}</span>
            </>
          )}
        </NavLink>
      ))}
    </nav>
  );
};

export default ThanhTabDuoi;
