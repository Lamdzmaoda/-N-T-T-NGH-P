import { Link, useLocation } from "react-router";
import { Target, PiggyBank, NotebookPen, BarChart3, Sparkles, Repeat, Users } from "lucide-react";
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
];

export default function SidebarProjectMenu() {
  const { pathname } = useLocation();
  return (
    <SidebarGroup>
      <SidebarGroupLabel className="text-[11px] font-bold text-slate-400 tracking-wider uppercase px-2">
        Kế hoạch &amp; Phân tích
      </SidebarGroupLabel>
      <SidebarMenu className="mt-1 space-y-1">
        {items.map(({ title, url, icon: Icon, badge }) => (
          <SidebarMenuItem key={url}>
            <SidebarMenuButton
              render={<Link to={url} aria-label={title} />}
              tooltip={title}
              isActive={pathname === url}
              className={
                pathname === url
                  ? "bg-blue-50 text-blue-700 font-semibold"
                  : "text-slate-600 hover:bg-slate-100"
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