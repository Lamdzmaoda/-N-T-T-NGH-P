import { useEffect } from "react";
import { RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAdminDashboardStore } from "@/stores/useAdminDashboardStore";
import { AdminStatGrid } from "@/components/admin/dashboard/AdminStatGrid";
import { AdminRegistrationChart } from "@/components/admin/dashboard/AdminRegistrationChart";
import { AdminTransactionChart } from "@/components/admin/dashboard/AdminTransactionChart";
import { AdminTopCategoryCard } from "@/components/admin/dashboard/AdminTopCategoryCard";
import { AdminSystemHealthCard } from "@/components/admin/dashboard/AdminSystemHealthCard";

const AdminDashboardPage = () => {
  const { loading, fetchDashboard, refreshHealth } = useAdminDashboardStore();

  useEffect(() => {
    fetchDashboard();
    refreshHealth();

    const interval = window.setInterval(() => {
      refreshHealth();
    }, 30_000);

    return () => window.clearInterval(interval);
  }, [fetchDashboard, refreshHealth]);

  const handleRefresh = () => {
    fetchDashboard();
    refreshHealth();
  };

  return (
    <div className="flex h-full min-h-0 min-w-0 flex-col gap-3 sm:gap-5">
      <div className="flex shrink-0 flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <h1 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
            Tổng quan hệ thống
          </h1>
          <p className="mt-1 hidden text-sm text-muted-foreground sm:block">
            Số liệu toàn hệ thống và tình trạng máy chủ theo thời gian thực.
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          aria-label="Làm mới tổng quan"
          className="size-10 shrink-0 rounded-lg sm:h-9 sm:w-auto"
          onClick={handleRefresh}
          disabled={loading}
        >
          <RefreshCw className={loading ? "animate-spin" : undefined} />
          <span className="hidden sm:inline">Làm mới</span>
        </Button>
      </div>

      <div className="min-h-0 min-w-0 flex-1 space-y-3 overflow-y-auto overscroll-contain pr-1 sm:space-y-5">
        <AdminStatGrid />

        <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
          <AdminRegistrationChart />
          <AdminTransactionChart />
        </div>

        <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
          <div className="xl:col-span-2">
            <AdminTopCategoryCard />
          </div>
          <AdminSystemHealthCard />
        </div>
      </div>
    </div>
  );
};

export default AdminDashboardPage;
