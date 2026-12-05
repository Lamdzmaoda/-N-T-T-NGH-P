import { SidebarTrigger } from "@/components/ui/sidebar"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { ChevronDown, LogOut, Search, Settings, UserRound } from "lucide-react"
import { useAuthStore } from "@/stores/useAuthStore"
import { NotificationDropdown } from "./NotificationDropdown"
import { useNavigate } from "react-router"
import { useState } from "react"
import { Avatar, AvatarFallback, AvatarImage } from "../ui/avatar"
import { LogoutDialog } from "@/components/auth/logout-dialog"
const DashboardHeader = () => {
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const [logoutOpen, setLogoutOpen] = useState(false)
  const displayName = user?.full_name || user?.username || "Người dùng";
  const initials = displayName.charAt(0).toUpperCase();
  return (
    <header className="flex h-16 shrink-0 items-center justify-between border-b border-border bg-card px-4 lg:px-6">
      {/* 1. Bên trái: Nút SidebarTrigger & Thanh Tìm Kiếm */}
      <div className="flex items-center gap-3 flex-1 max-w-md">
        <SidebarTrigger className="-ml-1 text-muted-foreground hover:text-foreground" />
        
        {/* Thanh tìm kiếm */}
        <div className="relative w-full hidden sm:block">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <input
            type="text"
            placeholder="Tìm kiếm giao dịch, ví, danh mục..."
            className="w-full h-9 pl-9 pr-12 text-xs rounded-lg border border-border bg-muted/40 text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary focus:bg-background transition-all"
          />
          <kbd className="absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none inline-flex h-5 select-none items-center gap-0.5 rounded border border-border bg-muted px-1.5 font-mono text-[10px] font-medium text-muted-foreground">
            <span>⌘</span>
          </kbd>
        </div>
      </div>
      {/* 2. Bên phải: Chuông thông báo & User Profile Badge */}
      <div className="flex items-center gap-3 sm:gap-4">
        <NotificationDropdown />
        <DropdownMenu>
          <DropdownMenuTrigger
            aria-label="Menu tài khoản"
            className="flex cursor-pointer items-center gap-2.5 rounded-lg p-1.5 text-left hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring"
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
            <ChevronDown className="size-4 text-muted-foreground md:ml-4" aria-hidden="true" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" sideOffset={8} className="w-56 rounded-xl p-2 shadow-lg">
            <DropdownMenuItem className="cursor-pointer gap-3 rounded-md px-3 py-3 text-sm" onClick={() => navigate("/profile")}>
              <UserRound className="size-5" aria-hidden="true" />
              Hồ sơ cá nhân
            </DropdownMenuItem>
            <DropdownMenuItem className="cursor-pointer gap-3 rounded-md px-3 py-3 text-sm" onClick={() => navigate("/profile#account-settings")}>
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
    </header>
  )
}

export default DashboardHeader
