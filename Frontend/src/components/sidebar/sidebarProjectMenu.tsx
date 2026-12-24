import { Link, useLocation } from "react-router";
import { Target, PiggyBank, NotebookPen, BarChart3, Sparkles, Repeat, Users, Trash2 } from "lucide-react";
import {
  SidebarGroup,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarMenuBadge,
} from "@/components/ui/sidebar";

const items = [
  { title: "Ngân sách", url: "/budgets", icon: Target },
  { title: "Giao dịch định kỳ", url: "/recurring-transactions", icon: Repeat },
  { title: "Tiết kiệm", url: "/savings", icon: PiggyBank },
  { title: "Sổ nợ", url: "/debts", icon: NotebookPen },
  { title: "Báo cáo", url: "/reports", icon: BarChart3 },
  { title: "Chi tiêu nhóm", url: "/groups", icon: Users },
  { title: "Trợ lý MoniQ AI", url: "/ai-assistant", icon: Sparkles, badge: "AI" },
  { title: "Thùng rác", url: "/trash", icon: Trash2 },
];

export default function SidebarProjectMenu() {
  const { pathname } = useLocation();
  return (
    <SidebarGroup>
      <SidebarGroupLabel className="px-2 text-xs font-bold uppercase tracking-wider text-muted-foreground">
        Kế hoạch &amp; Phân tích
      </SidebarGroupLabel>
      <SidebarMenu className="mt-1 flex flex-col gap-1">
        {items.map(({ title, url, icon: Icon, badge }) => (
          <SidebarMenuItem key={url}>
            <SidebarMenuButton
              data-tour={`nav-${url.replace("/", "") || "home"}`}
              render={<Link to={url} aria-label={title} />}
              tooltip={title}
              isActive={pathname === url}
              className={
                pathname === url
                  ? "bg-primary/10 text-primary font-semibold"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground"
              }
            >
              <Icon className="h-4 w-4" aria-hidden="true" />
              <span>{title}</span>
            </SidebarMenuButton>
            {badge && <SidebarMenuBadge>{badge}</SidebarMenuBadge>}
          </SidebarMenuItem>
        ))}
      </SidebarMenu>
    </SidebarGroup>
  );
}