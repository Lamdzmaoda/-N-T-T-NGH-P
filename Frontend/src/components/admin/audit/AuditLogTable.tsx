import {
  Eye,
  ChevronLeft,
  ChevronRight,
  Loader2,
  ScrollText,
} from "lucide-react";
import type { AuditLogItem } from "@/types/audit";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  TableHeader,
  TableBody,
  TableHead,
  TableRow,
  TableCell,
} from "@/components/ui/table";
import { useAuditLogStore } from "@/stores/useAuditLogStore";
import { auditActionLabel, auditActionTone } from "@/lib/auditLabels";

interface AuditLogTableProps {
  onViewLog: (log: AuditLogItem) => void;
}

export const AuditLogTable = ({ onViewLog }: AuditLogTableProps) => {
  const { logPage, loading, filters, setFilters, fetchLogs } =
    useAuditLogStore();

  const formatDateTime = (dateStr?: string) => {
    if (!dateStr) return "-";
    const d = new Date(dateStr);
    if (Number.isNaN(d.getTime())) return dateStr;
    return (
      d.toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" }) +
      " " +
      d.toLocaleDateString("vi-VN", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
      })
    );
  };

  const logs = logPage?.content || [];
  const totalElements = logPage?.totalElements || 0;
  const totalPages = Math.max(logPage?.totalPages || 1, 1);
  const currentPage = filters.page ?? 0;
  const pageSize = filters.size ?? 20;

  return (
    <Card className="flex min-h-0 flex-1 flex-col gap-0 overflow-hidden py-0">
      <div className="min-h-0 flex-1 overflow-auto">
        <table className="w-full caption-bottom text-xs">
          <TableHeader className="sticky top-0 z-10 border-b border-border bg-card">
            <TableRow className="hover:bg-card">
              <TableHead className="w-32">Thời gian</TableHead>
              <TableHead className="w-44">Người thực hiện</TableHead>
              <TableHead className="w-40">Hành động</TableHead>
              <TableHead className="w-32">Đối tượng</TableHead>
              <TableHead>Chi tiết</TableHead>
              <TableHead className="w-32">IP</TableHead>
              <TableHead className="w-14 text-center">Xem</TableHead>
            </TableRow>
          </TableHeader>

          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell
                  colSpan={7}
                  className="py-12 text-center text-muted-foreground"
                >
                  <Loader2 className="mx-auto mb-2 size-5 animate-spin text-primary" />
                  Đang tải nhật ký...
                </TableCell>
              </TableRow>
            ) : logs.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={7}
                  className="py-12 text-center text-muted-foreground"
                >
                  <ScrollText className="mx-auto mb-2 size-5 text-muted-foreground" />
                  Chưa có bản ghi nào phù hợp
                </TableCell>
              </TableRow>
            ) : (
              logs.map((log) => (
                <TableRow key={log.id}>
                  <TableCell className="whitespace-nowrap text-muted-foreground">
                    {formatDateTime(log.create_at)}
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-col">
                      <span className="truncate font-semibold text-foreground">
                        {log.actorUsername || "—"}
                      </span>
                      <span className="truncate text-[10px] text-muted-foreground">
                        {log.actorEmail || "—"}
                      </span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant={auditActionTone(log.action)}
                      className="text-[10px] font-semibold"
                    >
                      {auditActionLabel(log.action)}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-col">
                      <span className="text-[10px] uppercase text-muted-foreground">
                        {log.targetType || "—"}
                      </span>
                      <span className="truncate font-medium text-foreground">
                        {log.targetLabel || "—"}
                      </span>
                    </div>
                  </TableCell>
                  <TableCell className="max-w-72 truncate text-muted-foreground">
                    {log.detail || "—"}
                  </TableCell>
                  <TableCell className="whitespace-nowrap font-mono text-[10px] text-muted-foreground">
                    {log.ipAddress || "—"}
                  </TableCell>
                  <TableCell className="text-center">
                    <Button
                      variant="ghost"
                      size="icon-xs"
                      type="button"
                      onClick={() => onViewLog(log)}
                      title="Xem chi tiết"
                    >
                      <Eye className="size-3.5" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </table>
      </div>

      {/* Footer phân trang ghim cố định */}
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-x-3 gap-y-1 border-t border-border bg-card px-3 py-2 text-xs text-muted-foreground">
        <div className="flex items-center gap-2">
          <span>Hiển thị</span>
          <select
            value={pageSize}
            aria-label="Số bản ghi mỗi trang"
            onChange={(e) => {
              const newSize = Number(e.target.value);
              setFilters({ size: newSize, page: 0 });
              fetchLogs(0);
            }}
            className="h-7 cursor-pointer border border-border bg-background px-2 text-xs font-semibold text-foreground outline-none focus:border-ring"
          >
            <option value={10}>10</option>
            <option value={20}>20</option>
            <option value={50}>50</option>
          </select>
          <span>
            trong tổng số{" "}
            <strong className="text-foreground">{totalElements}</strong> bản ghi
          </span>
        </div>

        <div className="ml-auto flex items-center gap-1">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={currentPage <= 0 || loading}
            onClick={() => fetchLogs(currentPage - 1)}
            aria-label="Trang trước"
          >
            <ChevronLeft className="size-4" />
            <span className="hidden sm:inline">Trước</span>
          </Button>
          <span className="px-1 text-xs font-semibold text-foreground">
            Trang {currentPage + 1} / {totalPages}
          </span>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={currentPage + 1 >= totalPages || loading}
            onClick={() => fetchLogs(currentPage + 1)}
            aria-label="Trang sau"
          >
            <span className="hidden sm:inline">Sau</span>
            <ChevronRight className="size-4" />
          </Button>
        </div>
      </div>
    </Card>
  );
};
