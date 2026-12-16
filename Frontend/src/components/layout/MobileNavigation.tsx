import { useRef, useState } from "react";
import { ArrowLeftRight, ChartNoAxesCombined, House, Plus, Sparkles } from "lucide-react";
import { NavLink } from "react-router";
import AddTransactionModal from "@/components/transaction/dialog/AddTransactionModal";
import { cn } from "@/lib/utils";

const destinations = [
  { to: "/", label: "Tổng quan", icon: House },
  { to: "/transactions", label: "Giao dịch", icon: ArrowLeftRight },
  { to: "/reports", label: "Báo cáo", icon: ChartNoAxesCombined },
  { to: "/ai-assistant", label: "Trợ lý AI", icon: Sparkles },
] as const;

function MobileLink({ destination }: { destination: (typeof destinations)[number] }) {
  const Icon = destination.icon;
  return (
    <NavLink to={destination.to} end={destination.to === "/"}
      className={({ isActive }) => cn(
        "flex min-w-0 flex-col items-center justify-center gap-1 rounded-md px-1 py-2 text-center text-xs leading-tight focus-visible:outline-2 focus-visible:outline-ring",
        isActive ? "bg-primary/10 font-semibold text-primary" : "text-muted-foreground",
      )}>
      <Icon className="size-5 shrink-0" aria-hidden="true" />
      <span>{destination.label}</span>
    </NavLink>
  );
}

export default function MobileNavigation() {
  const [adding, setAdding] = useState(false);
  const addButton = useRef<HTMLButtonElement>(null);

  return (
    <>
      <nav className="mobile-navigation shrink-0 border-t border-border bg-card px-2 pt-1" aria-label="Điều hướng điện thoại">
        <MobileLink destination={destinations[0]} />
        <MobileLink destination={destinations[1]} />
        <button ref={addButton} type="button" aria-label="Thêm giao dịch" aria-haspopup="dialog"
          className="flex min-w-0 flex-col items-center justify-center gap-1 rounded-md px-1 py-1 text-xs font-semibold text-primary focus-visible:outline-2 focus-visible:outline-ring"
          onClick={() => setAdding(true)}>
          <span className="grid size-8 place-items-center rounded-lg bg-primary text-primary-foreground">
            <Plus className="size-5" aria-hidden="true" />
          </span>
          <span>Thêm</span>
        </button>
        <MobileLink destination={destinations[2]} />
        <MobileLink destination={destinations[3]} />
      </nav>
      {adding && (
        <AddTransactionModal open onOpenChange={open => {
          setAdding(open);
          if (!open) requestAnimationFrame(() => addButton.current?.focus());
        }} />
      )}
    </>
  );
}
