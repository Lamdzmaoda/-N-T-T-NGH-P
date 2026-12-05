import { AppSidebar } from "@/components/app-sidebar";
import DashboardHeader from "@/components/layout/DashboardHeader";
import SavingGoals from "@/components/savings/SavingGoals";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import "@/components/budget/budget-theme.css";

export default function SavingsPage() {
  return (
    <SidebarProvider>
      <AppSidebar />
      <SidebarInset className="savings-theme flex h-dvh min-w-0 flex-col overflow-hidden bg-background">
        <DashboardHeader />
        <main className="min-h-0 flex-1 overflow-y-auto px-4 py-5 md:p-6">
          <div className="mx-auto grid max-w-7xl gap-5">
            <header>
              <h1 className="text-2xl font-bold tracking-tight text-foreground">Tiết kiệm</h1>
              <p className="mt-1 text-sm text-muted-foreground">Theo dõi mục tiêu tiết kiệm của bạn.</p>
            </header>
            <SavingGoals />
          </div>
        </main>
      </SidebarInset>
    </SidebarProvider>
  );
}
