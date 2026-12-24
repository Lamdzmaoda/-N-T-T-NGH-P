import { Link, useLocation } from "react-router";
import { House, Wallet, ArrowLeftRight, LayoutGrid } from "lucide-react";
import { SidebarGroup, SidebarGroupLabel, SidebarMenu, SidebarMenuItem, SidebarMenuButton } from "@/components/ui/sidebar";

const items = [
  { title: "Tổng quan", url: "/", icon: House },
  { title: "Ví của tôi", url: "/wallets", icon: Wallet },
  { title: "Giao dịch", url: "/transactions", icon: ArrowLeftRight },
  { title: "Danh mục", url: "/categories", icon: LayoutGrid },
];

export default function SidebarMainMenu() {
  const { pathname } = useLocation();
  return <SidebarGroup>
    <SidebarGroupLabel className="px-2 text-xs font-bold uppercase tracking-wider text-muted-foreground">Không gian của bạn</SidebarGroupLabel>
    <SidebarMenu className="mt-1 flex flex-col gap-1">
      {items.map(({ title, url, icon: Icon }) => <SidebarMenuItem key={url}>
        <SidebarMenuButton
          data-tour={`nav-${url.replace("/", "") || "home"}`}
          render={<Link to={url} aria-label={title} />}
          tooltip={title}
          isActive={pathname === url}
          className={pathname === url ? "bg-primary/10 font-semibold text-primary" : "text-muted-foreground hover:bg-muted hover:text-foreground"}>
          <Icon className="h-4 w-4" aria-hidden="true" /><span>{title}</span>
        </SidebarMenuButton>
      </SidebarMenuItem>)}
    </SidebarMenu>
  </SidebarGroup>;
}
