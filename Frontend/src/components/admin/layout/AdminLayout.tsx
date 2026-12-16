import { useState } from "react";
import { Outlet, useLocation, useNavigate } from "react-router";
import { ShieldAlert } from "lucide-react";
import { useAuthStore } from "@/stores/useAuthStore";
import { LogoutDialog } from "@/components/auth/logout-dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useIsMobile } from "@/hooks/use-mobile";
import { AdminMobileNavigation, AdminNavigation } from "./AdminNavigation";
import { adminPages } from "./adminPages";

export default function AdminLayout() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const user = useAuthStore((state) => state.user);
  const compact = useIsMobile(1024);
  const [logoutOpen, setLogoutOpen] = useState(false);

  const isAdmin = user?.roles?.some((role) => role.name === "ADMIN" || role.name === "ROLE_ADMIN");
  if (!isAdmin) {
    return (
      <div className="app-page-surface flex min-h-screen flex-col items-center justify-center bg-background p-6 text-center">
        <ShieldAlert className="mb-4 size-16 text-destructive" aria-hidden="true" />
        <h1 className="text-2xl font-bold text-foreground">Quyền truy cập bị từ chối</h1>
        <p className="mt-2 max-w-md text-sm text-muted-foreground">
          Trang quản trị này chỉ dành riêng cho tài khoản có quyền Quản trị viên (ROLE_ADMIN).
        </p>
        <Button type="button" onClick={() => navigate("/")} className="mt-6">Về MoniQ</Button>
      </div>
    );
  }

  const title = adminPages.find((page) => page.path === pathname)?.label ?? "Tổng quan";
  const userName = user?.full_name?.trim() || "Admin";
  const openLogout = () => setLogoutOpen(true);

  return (
    <div className="flex h-screen overflow-hidden bg-muted/30 font-sans text-foreground supports-[height:100dvh]:h-dvh">
      <aside className="hidden w-64 shrink-0 flex-col border-r border-border bg-card lg:flex">
        <div className="flex h-16 shrink-0 items-center gap-2 border-b border-border px-5">
          <span className="text-lg font-black text-primary">MoniQ</span>
          <Badge variant="secondary" className="rounded-full">Quản trị</Badge>
        </div>
        <AdminNavigation openLogout={openLogout} />
      </aside>
      <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
        <header className="flex h-14 shrink-0 items-center gap-2 border-b border-border bg-card px-3 md:h-16 md:px-6">
          {compact && <AdminMobileNavigation openLogout={openLogout} />}
          <div className="min-w-0 flex-1">
            <p className="text-xs font-medium text-muted-foreground">Quản trị MoniQ</p>
            <p className="truncate text-sm font-semibold text-foreground">{title}</p>
          </div>
          <div className="flex min-w-0 shrink-0 items-center gap-2">
            <div role="img" aria-label={userName} className="grid size-8 shrink-0 place-items-center rounded-full bg-primary/10 text-xs font-bold text-primary">
              {userName.charAt(0).toUpperCase()}
            </div>
            <span className="hidden max-w-36 truncate text-xs font-semibold text-foreground md:block">{userName}</span>
          </div>
        </header>
        <main className="app-page-surface flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden p-3 sm:p-4 lg:p-6">
          <Outlet />
        </main>
      </div>
      <LogoutDialog open={logoutOpen} onOpenChange={setLogoutOpen} />
    </div>
  );
}
