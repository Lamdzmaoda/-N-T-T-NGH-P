import { useState } from "react";
import { Link, NavLink } from "react-router";
import { Home, LogOut, Menu, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetClose, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";

import { adminPages } from "./adminPages";

const linkClass = "flex min-h-11 items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring lg:min-h-9 lg:text-xs";
const idleClass = "text-muted-foreground hover:bg-muted hover:text-foreground";

export function AdminNavigation({ closeMenu, openLogout }: { closeMenu?: () => void; openLogout: () => void }) {
  return (
    <>
      <nav aria-label="Điều hướng quản trị" className="flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto overscroll-contain p-3">
        {adminPages.map(({ path, label, icon: Icon }) => (
          <NavLink key={path} to={path} end onClick={closeMenu}
            className={({ isActive }) => cn(linkClass, isActive ? "bg-primary/10 font-semibold text-primary" : idleClass)}
          >
            <Icon aria-hidden="true" className="size-4 shrink-0" />
            {label}
          </NavLink>
        ))}
      </nav>
      <div className="grid shrink-0 gap-1 border-t border-border p-3">
        <Link to="/" onClick={closeMenu} className={cn(linkClass, idleClass)}>
          <Home aria-hidden="true" className="size-4 shrink-0" />
          Về MoniQ
        </Link>
        <Button type="button" variant="ghost"
          className={cn(linkClass, "w-full justify-start text-destructive hover:bg-destructive/10 hover:text-destructive")}
          onClick={() => {
            closeMenu?.();
            openLogout();
          }}
        >
          <LogOut aria-hidden="true" className="size-4" />
          Đăng xuất
        </Button>
      </div>
    </>
  );
}

export function AdminMobileNavigation({ openLogout }: { openLogout: () => void }) {
  const [open, setOpen] = useState(false);

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger aria-label="Mở menu quản trị"
        render={<Button type="button" variant="outline" size="icon" className="size-11 shrink-0 rounded-lg" />}
      >
        <Menu aria-hidden="true" />
      </SheetTrigger>
      <SheetContent side="left" showCloseButton={false} className="max-w-sm">
        <SheetHeader className="flex shrink-0 flex-row items-center justify-between gap-2 border-b border-border p-3">
          <SheetTitle className="text-base font-semibold">Quản trị MoniQ</SheetTitle>
          <SheetClose aria-label="Đóng menu quản trị"
            render={<Button type="button" variant="ghost" size="icon" className="size-11 shrink-0 rounded-lg" />}
          >
            <X aria-hidden="true" />
          </SheetClose>
        </SheetHeader>
        <AdminNavigation closeMenu={() => setOpen(false)} openLogout={openLogout} />
      </SheetContent>
    </Sheet>
  );
}
