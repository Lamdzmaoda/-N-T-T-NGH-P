import { SidebarProvider } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/app-sidebar";
import { SidebarInset } from "@/components/ui/sidebar";
import DashboardHeader from "@/components/layout/DashboardHeader";
import DashboardGreeting from "@/components/layout/DashboardGreeting";
import StatCards from "@/components/dashboard/StatCards";
import CashFlowChart from "@/components/dashboard/CashFlowChart";
import ExpenseStructureChart from "@/components/dashboard/ExpenseStructureChart";
import RecentTransactions from "@/components/dashboard/RecentTransactions";
import BudgetProgress from "@/components/dashboard/BudgetProgress";
import "@/styles/dashboard/dashboard-motion.css";

const HomePage = () => {
  return (
    <SidebarProvider>
      {/* 1. Thanh Sidebar bên trái */}
      <AppSidebar />
      {/* 2. Toàn bộ phần nội dung bên phải (Header + Ruột trang) */}
      <SidebarInset className="relative flex h-screen flex-col overflow-hidden bg-muted/40">
        <div className="dashboard-aurora" aria-hidden="true">
          <span className="dashboard-aurora__blob dashboard-aurora__blob--a" />
          <span className="dashboard-aurora__blob dashboard-aurora__blob--b" />
        </div>
        <DashboardHeader />
        <main className="dash-enter relative z-10 min-h-0 flex-1 space-y-6 overflow-y-auto p-4 md:p-6 lg:p-8">
          <DashboardGreeting />
          <StatCards />
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <CashFlowChart />
            <ExpenseStructureChart />
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <RecentTransactions />
            <BudgetProgress />
          </div>
        </main>
      </SidebarInset>
    </SidebarProvider>
  );
};

export default HomePage;
