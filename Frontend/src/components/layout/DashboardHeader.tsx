import { SidebarTrigger } from "@/components/ui/sidebar"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { ChevronDown, HelpCircle, LayoutDashboard, LogOut, Search, Settings, UserRound } from "lucide-react"
import { useAuthStore } from "@/stores/useAuthStore"
import { NotificationDropdown } from "./NotificationDropdown"
import { useLocation, useNavigate } from "react-router"
import { useEffect, useState, type ReactNode } from "react"
import { cn } from "@/lib/utils"
import { Avatar, AvatarFallback, AvatarImage } from "../ui/avatar"
import { Button } from "../ui/button"
import { LogoutDialog } from "@/components/auth/logout-dialog"
import { ThemeSwitch } from "@/components/ui/ThemeSwitch"
import { CommandSearchModal } from "./CommandSearchModal"
import { hasDedicatedTour, hasSeenPageTour, startMoniqTour } from "@/lib/onboardingTour"
const DashboardHeader = ({ compactTitle, compactActions }: {
  compactTitle?: ReactNode
  compactActions?: ReactNode
}) => {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { user } = useAuthStore();
  const [logoutOpen, setLogoutOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)

  useEffect(() => {
    if (pathname === "/" || !hasDedicatedTour(pathname) || hasSeenPageTour(pathname)) return;
    const timer = window.setTimeout(() => {
      startMoniqTour(pathname, true);
    }, 650);
    return () => window.clearTimeout(timer);
  }, [pathname]);
  const displayName = user?.full_name || user?.username || "Người dùng";
  const isAdmin =
    user?.roles?.some(
      (role) => role.name === "ADMIN" || role.name === "ROLE_ADMIN",
    ) ?? false;
  const initials = displayName.charAt(0).toUpperCase();
  return (
    <header className="flex h-14 shrink-0 items-center justify-between border-b border-border bg-card px-3 md:h-16 md:px-4 lg:px-6">
      {/* 1. Bên trái: Nút SidebarTrigger & Thanh Tìm Kiếm */}
      <div className={cn("flex min-w-0 flex-1 items-center gap-2 max-w-md md:gap-3", compactTitle && "max-w-none")}>
        <SidebarTrigger aria-label="Mở menu" className="-ml-1 size-11 text-muted-foreground hover:text-foreground md:size-7" />
        {compactTitle ? <div className="min-w-0 lg:hidden">{compactTitle}</div>
          : <span className="truncate text-base font-semibold md:hidden">MoniQ</span>}
        
        {/* Thanh tìm kiếm nhanh (Ctrl+K) */}
        <button
          type="button"
          onClick={() => setSearchOpen(true)}
          className={cn(
            "relative hidden h-9 w-full cursor-pointer items-center rounded-lg border border-border bg-muted/40 pl-9 pr-12 text-left text-xs text-muted-foreground transition-colors hover:border-primary/50 hover:bg-muted/70 focus-visible:outline-2 focus-visible:outline-ring",
            compactTitle ? "lg:flex lg:max-w-md" : "md:flex"
          )}
        >
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <span className="truncate">Tìm nhanh trang, ví, báo cáo, AI...</span>
          <kbd className="pointer-events-none absolute right-2.5 top-1/2 inline-flex h-5 -translate-y-1/2 select-none items-center gap-0.5 rounded border border-border bg-muted px-1.5 font-mono text-[10px] font-medium text-muted-foreground">
            <span>⌘K</span>
          </kbd>
        </button>
      </div>
      {/* 2. Bên phải: Chuông thông báo & User Profile Badge */}
      {compactActions && <div className="flex shrink-0 items-center gap-1 lg:hidden">{compactActions}</div>}
      <div className={cn("flex shrink-0 items-center gap-1.5 md:gap-3", compactActions && "hidden lg:flex")}>
        <ThemeSwitch />
        <Button
          type="button"
          variant="ghost"
          size="icon"
          data-tour="help-button"
          aria-label="Hướng dẫn sử dụng"
          title="Hướng dẫn sử dụng"
          onClick={() => startMoniqTour(pathname)}
          className="size-9 rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground"
        >
          <HelpCircle className="size-5" aria-hidden="true" />
        </Button>
        <NotificationDropdown />
        <DropdownMenu>
          <DropdownMenuTrigger
            aria-label="Menu tài khoản"
            className="flex min-h-11 min-w-11 cursor-pointer items-center justify-center gap-2.5 rounded-lg p-1.5 text-left hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring"
          >
            <Avatar className="size-9 rounded-xl">
              <AvatarImage src={user?.avatarUrl || undefined} alt="" className="object-cover" />
              <AvatarFallback className="rounded-xl bg-primary/10 text-xs font-bold text-primary">
                {initials}
              </AvatarFallback>
            </Avatar>
            <div className="hidden flex-col md:flex">
              <span className="text-xs font-semibold leading-tight text-foreground">
                {displayName}
              </span>
              <span className="text-[10px] font-medium text-muted-foreground">
                {user?.provider === "GOOGLE" ? "Google Account" : "Tài khoản cá nhân"}
              </span>
            </div>
            <ChevronDown className="ml-4 hidden size-4 text-muted-foreground md:block" aria-hidden="true" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" sideOffset={8} className="w-56 rounded-xl p-2 shadow-lg">
            {isAdmin && (
              <DropdownMenuItem
                className="cursor-pointer gap-3 rounded-md px-3 py-3 text-sm"
                onClick={() => navigate("/admin")}
              >{/*  */}
                <LayoutDashboard className="size-5" aria-hidden="true" />
                Trang quản trị
              </DropdownMenuItem>
            )}
            <DropdownMenuItem className="cursor-pointer gap-3 rounded-md px-3 py-3 text-sm" onClick={() => navigate("/profile")}>
              <UserRound className="size-5" aria-hidden="true" />
              Hồ sơ cá nhân
            </DropdownMenuItem>
            <DropdownMenuItem className="cursor-pointer gap-3 rounded-md px-3 py-3 text-sm" onClick={() => navigate("/settings")}>
              <Settings className="size-5" aria-hidden="true" />
              Cài đặt tài khoản
            </DropdownMenuItem>
            <DropdownMenuSeparator className="mx-1 my-1" />
            <DropdownMenuItem variant="destructive" className="cursor-pointer gap-3 rounded-md px-3 py-3 text-sm" onClick={() => setLogoutOpen(true)}>
              <LogOut className="size-5" aria-hidden="true" />
              Đăng xuất
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      <LogoutDialog open={logoutOpen} onOpenChange={setLogoutOpen} />
      <CommandSearchModal open={searchOpen} onOpenChange={setSearchOpen} />
    </header>
  )
}

export default DashboardHeader
