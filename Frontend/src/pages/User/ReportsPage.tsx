import { AppSidebar } from "@/components/app-sidebar";
import DashboardHeader from "@/components/layout/DashboardHeader";
import ReportsContent from "@/components/report/content/ReportsContent";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import "@/components/budget/budget-theme.css";

export default function ReportsPage() {
  return <SidebarProvider><AppSidebar /><SidebarInset className="savings-theme flex h-dvh min-w-0 flex-col overflow-hidden bg-background">
    <DashboardHeader />
    <main className="min-h-0 flex-1 overflow-y-auto px-4 py-5 md:p-6"><ReportsContent /></main>
  </SidebarInset></SidebarProvider>;
}
