import { useEffect, useState } from "react";
import { ScrollText } from "lucide-react";
import type { AuditLogItem } from "@/types/audit";
import { useAuditLogStore } from "@/stores/useAuditLogStore";
import { AuditLogFilterBar } from "@/components/admin/audit/AuditLogFilterBar";
import { AuditLogTable } from "@/components/admin/audit/AuditLogTable";
import AuditLogDetailDialog from "@/components/admin/audit/AuditLogDetailDialog";

const AdminAuditLogPage = () => {
  const { fetchLogs, fetchFilterOptions } = useAuditLogStore();
  const [selectedLog, setSelectedLog] = useState<AuditLogItem | null>(null);
  const [isDetailOpen, setIsDetailOpen] = useState(false);

  useEffect(() => {
    fetchLogs(0);
    fetchFilterOptions();
  }, [fetchLogs, fetchFilterOptions]);

  return (
    <div className="flex h-full min-h-0 flex-col gap-4">
      {/* 1. Tiêu đề trang (ghim) */}
      <div className="flex shrink-0 items-start justify-between gap-2">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-black tracking-tight text-foreground">
            <ScrollText className="size-6 text-primary" />
            Nhật ký hoạt động
          </h1>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Ghi lại mọi thao tác quản trị: tạo/khóa người dùng, phân quyền, đặt
            lại mật khẩu.
          </p>
        </div>
      </div>

      {/* 2. Bộ lọc (ghim) */}
      <div className="shrink-0">
        <AuditLogFilterBar />
      </div>

      {/* 3. Bảng dữ liệu (chỉ rows cuộn) */}
      <AuditLogTable
        onViewLog={(log) => {
          setSelectedLog(log);
          setIsDetailOpen(true);
        }}
      />

      <AuditLogDetailDialog
        log={selectedLog}
        open={isDetailOpen}
        onOpenChange={setIsDetailOpen}
      />
    </div>
  );
};

export default AdminAuditLogPage;
