import { AppSidebar } from "@/components/app-sidebar";
import DashboardHeader from "@/components/layout/DashboardHeader";
import DebtLedger from "@/components/savings/DebtLedger";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import "@/styles/budget/budget-theme.css";

export default function DebtsPage() {
  return (
    <SidebarProvider>
      <AppSidebar />
      <SidebarInset className="savings-theme flex h-dvh min-w-0 flex-col overflow-hidden bg-background">
        <DashboardHeader />
        <main className="debt-color-preview min-h-0 min-w-0 flex-1 overflow-y-auto overscroll-contain p-3 md:p-6">
          <div className="dash-enter mx-auto max-w-7xl">
            <DebtLedger />
          </div>
        </main>
      </SidebarInset>
    </SidebarProvider>
  );
}
