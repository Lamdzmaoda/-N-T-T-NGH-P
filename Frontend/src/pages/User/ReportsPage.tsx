import { AppSidebar } from "@/components/app-sidebar";
import DashboardHeader from "@/components/layout/DashboardHeader";
import ReportsContent from "@/components/report/content/ReportsContent";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import "@/styles/budget/budget-theme.css";
import { useSearchParams } from "react-router";
import { getReportStore, ReportStoreContext } from "@/stores/useReportStore";
import { useAuthStore } from "@/stores/useAuthStore";
import { lazy, Suspense, useState } from "react";
import { Button } from "@/components/ui/button";

const HealthReport = lazy(() => import("@/components/report/HealthReport"));
const MonthlyReport = lazy(() => import("@/components/report/MonthlyReport"));
const views = [["overview", "Tổng quan"], ["forecast", "Dự báo dòng tiền"], ["health", "Sức khỏe tài chính"], ["monthly", "Tổng kết tháng"]] as const;
const shortLabels = { overview: "Tổng quan", forecast: "Dòng tiền", health: "Sức khỏe", monthly: "Tổng kết" };
const ForecastReport = lazy(() => import("@/components/report/forecast/ForecastReport"));

export default function ReportsPage() {
  const ownerId = useAuthStore(state => state.user?.id);
  const [params, setParams] = useSearchParams();
  const view = views.find(([id]) => params.get("view") === id)?.[0] ?? "overview";
  return <SidebarProvider><AppSidebar /><SidebarInset className="savings-theme flex h-screen min-w-0 flex-col overflow-hidden bg-background">
    <DashboardHeader />
    <nav data-tour="report-nav" aria-label="Chế độ báo cáo" className="shrink-0 border-b border-border bg-card px-2 py-1 md:px-6 md:py-2">
      <div className="mx-auto grid max-w-7xl grid-cols-4 gap-1 md:flex md:flex-wrap">
        {views.map(([id, label]) => (
          <Button key={id} data-tour={`report-tab-${id}`} size="sm" className="h-11 min-w-0 whitespace-normal px-1 md:h-8 md:px-2.5" variant={view === id ? "secondary" : "ghost"} aria-label={label} aria-pressed={view === id}
            onClick={() => setParams(previous => {
              previous.set("view", id);
              return previous;
            })}><span className="md:hidden">{shortLabels[id]}</span><span className="hidden md:inline">{label}</span></Button>
        ))}
      </div>
    </nav>
    <main key={view} className="dash-enter min-h-0 min-w-0 flex-1 overflow-y-auto px-3 py-4 md:p-6">
      <ReportView key={JSON.stringify([ownerId, view])} ownerId={ownerId} view={view} />
    </main>
  </SidebarInset></SidebarProvider>;
}

function ReportView({ ownerId, view }: { ownerId?: string; view: typeof views[number][0] }) {
  const [store] = useState(() => getReportStore(ownerId));
  return (
    <ReportStoreContext.Provider value={store}>
      <Suspense fallback={<p role="status">Đang mở báo cáo…</p>}>
        {view === "monthly" ? <MonthlyReport /> : view === "health" ? <HealthReport /> : view === "forecast" ? <ForecastReport /> : <ReportsContent />}
      </Suspense>
    </ReportStoreContext.Provider>
  );
}
