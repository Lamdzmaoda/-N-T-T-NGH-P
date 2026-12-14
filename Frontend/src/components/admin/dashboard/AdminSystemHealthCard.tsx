import {
  CircleAlert,
  CircleCheck,
  Database,
  HardDrive,
  RefreshCw,
  Server,
  Timer,
  TriangleAlert,
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useAdminDashboardStore } from "@/stores/useAdminDashboardStore";

const statusMeta = (status?: string) => {
  if (status === "DOWN") {
    return { label: "Sự cố", variant: "destructive" as const, icon: CircleAlert };
  }
  if (status === "WARNING") {
    return { label: "Cảnh báo", variant: "outline" as const, icon: TriangleAlert };
  }
  return { label: "Ổn định", variant: "secondary" as const, icon: CircleCheck };
};

const formatUptime = (seconds: number) => {
  const days = Math.floor(seconds / 86_400);
  const hours = Math.floor((seconds % 86_400) / 3_600);
  const minutes = Math.floor((seconds % 3_600) / 60);
  if (days > 0) return `${days} ngày ${hours} giờ`;
  if (hours > 0) return `${hours} giờ ${minutes} phút`;
  return `${minutes} phút`;
};

export function AdminSystemHealthCard() {
  const { health, healthLoading, refreshHealth } = useAdminDashboardStore();
  const meta = statusMeta(health?.status);
  const StatusIcon = meta.icon;

  return (
    <Card className="border-border shadow-xs">
      <CardHeader className="flex flex-row items-start justify-between gap-3 pb-2">
        <div>
          <CardTitle className="text-base font-semibold text-foreground">
            Sức khỏe hệ thống
          </CardTitle>
          <CardDescription className="text-xs text-muted-foreground">
            Tự động làm mới mỗi 30 giây
          </CardDescription>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant={meta.variant} className="gap-1">
            <StatusIcon className="size-3" aria-hidden="true" />
            {meta.label}
          </Badge>
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={() => refreshHealth()}
            disabled={healthLoading}
            aria-label="Làm mới trạng thái hệ thống"
          >
            <RefreshCw className={healthLoading ? "animate-spin" : undefined} />
          </Button>
        </div>
      </CardHeader>
      <CardContent className="pt-2">
        {!health ? (
          <div className="flex flex-col gap-3">
            {Array.from({ length: 5 }).map((_, index) => (
              <Skeleton key={index} className="h-6 w-full rounded-md" />
            ))}
          </div>
        ) : (
          <div className="flex flex-col gap-3 text-xs">
            <div className="flex items-center justify-between gap-3">
              <span className="flex items-center gap-2 text-muted-foreground">
                <Database className="size-4" aria-hidden="true" />
                Cơ sở dữ liệu
              </span>
              <span className="font-semibold text-foreground">
                {health.databaseUp ? "Kết nối OK" : "Mất kết nối"}
                {health.databaseLatencyMs >= 0
                  ? ` · ${health.databaseLatencyMs} ms`
                  : ""}
              </span>
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="flex items-center gap-2 text-muted-foreground">
                <HardDrive className="size-4" aria-hidden="true" />
                Bộ nhớ JVM
              </span>
              <span className="font-semibold text-foreground">
                {health.heapUsedMb} / {health.heapMaxMb} MB (
                {health.heapUsagePercent}%)
              </span>
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="flex items-center gap-2 text-muted-foreground">
                <Timer className="size-4" aria-hidden="true" />
                Thời gian hoạt động
              </span>
              <span className="font-semibold text-foreground">
                {formatUptime(health.uptimeSeconds)}
              </span>
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="flex items-center gap-2 text-muted-foreground">
                <Server className="size-4" aria-hidden="true" />
                Máy chủ
              </span>
              <span className="font-semibold text-foreground">
                {health.availableProcessors} CPU · JDK {health.javaVersion}
              </span>
            </div>
            <div className="flex items-center justify-between gap-3 border-t border-border pt-3">
              <span className="text-muted-foreground">
                {health.applicationName} · profile {health.activeProfile}
              </span>
              <span className="text-muted-foreground">
                {new Date(health.serverTime).toLocaleString("vi-VN")}
              </span>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}