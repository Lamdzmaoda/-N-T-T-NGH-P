import { useEffect } from "react";
import { SidebarProvider, SidebarInset } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/app-sidebar";
import DashboardHeader from "@/components/layout/DashboardHeader";
import { Link, useNavigate } from "react-router";
import { Activity, ArrowRight, Sparkles } from "lucide-react";
import DashboardGreeting from "@/components/layout/DashboardGreeting";
import StatCards from "@/components/dashboard/StatCards";
import CashFlowChart from "@/components/dashboard/CashFlowChart";
import ExpenseStructureChart from "@/components/dashboard/ExpenseStructureChart";
import RecentTransactions from "@/components/dashboard/RecentTransactions";
import BudgetProgress from "@/components/dashboard/BudgetProgress";
import { Button } from "@/components/ui/button";
import { startMoniqTour, hasSeenPageTour } from "@/lib/onboardingTour";
import "@/styles/dashboard/dashboard-motion.css";

const HomePage = () => {
  const navigate = useNavigate();

  useEffect(() => {
    if (hasSeenPageTour("/")) return;
    const timer = window.setTimeout(() => {
      startMoniqTour("/", true);
    }, 650);
    return () => window.clearTimeout(timer);
  }, []);

  return (
    <SidebarProvider>
      {/* 1. Thanh Sidebar bên trái */}
      <AppSidebar />
      {/* 2. Toàn bộ phần nội dung bên phải (Header + Ruột trang) */}
      <SidebarInset className="relative flex h-screen flex-col overflow-hidden bg-muted/40">
        <DashboardHeader />
        <main className="dash-enter relative z-10 flex min-h-0 flex-1 flex-col gap-6 overflow-y-auto p-4 md:p-6 lg:p-8">
          <DashboardGreeting />
          <div data-tour="dash-stats">
            <StatCards />
          </div>

          <div data-tour="dash-ai-health" className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            <Link
              to="/reports?view=health"
              className="glass-panel flex items-center justify-between gap-3 rounded-2xl border border-border p-4 transition-colors hover:bg-accent lg:col-span-5"
            >
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <Activity className="h-5 w-5" />
                </div>
                <div className="flex flex-col">
                  <span className="text-sm font-semibold text-foreground">
                    Sức khỏe tài chính
                  </span>
                  <span className="text-xs text-muted-foreground">
                    Xem điểm tháng này &amp; 5 tiêu chí đánh giá
                  </span>
                </div>
              </div>
              <ArrowRight className="h-4 w-4 shrink-0 text-primary" />
            </Link>

            <div className="glass-panel flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border p-4 lg:col-span-7">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <Sparkles className="h-5 w-5" />
                </div>
                <div className="flex flex-col">
                  <span className="text-sm font-semibold text-foreground">
                    Trợ lý MoniQ AI chủ động
                  </span>
                  <span className="text-xs text-muted-foreground">
                    Phát hiện chi tiêu bất thường, mô phỏng mua sắm &amp; tổng kết tháng
                  </span>
                </div>
              </div>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() =>
                  navigate("/ai-assistant", {
                    state: {
                      autoPrompt:
                        "Hãy phân tích nhanh tình hình tài chính tháng này và chỉ ra các khoản chi tiêu bất thường của tôi.",
                    },
                  })
                }
              >
                Hỏi AI ngay
              </Button>
            </div>
          </div>

          <div data-tour="dash-charts" className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            <CashFlowChart />
            <ExpenseStructureChart />
          </div>
          <div data-tour="dash-recent" className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            <RecentTransactions />
            <BudgetProgress />
          </div>
        </main>
      </SidebarInset>
    </SidebarProvider>
  );
};

export default HomePage;
