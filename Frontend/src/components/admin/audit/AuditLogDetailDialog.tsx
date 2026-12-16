import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import type { AuditLogItem } from "@/types/audit";
import {
  auditActionLabel,
  auditActionTone,
  auditTargetLabel,
} from "@/lib/auditLabels";

interface AuditLogDetailDialogProps {
  log: AuditLogItem | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const formatDateTime = (dateStr?: string) => {
  if (!dateStr) return "—";
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleString("vi-VN", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
};

const AuditLogDetailDialog = ({
  log,
  open,
  onOpenChange,
}: AuditLogDetailDialogProps) => {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle className="text-base font-bold">
            Chi tiết nhật ký
          </DialogTitle>
          <DialogDescription className="text-xs">
            {formatDateTime(log?.create_at)}
          </DialogDescription>
        </DialogHeader>

        {log && (
          <div className="flex flex-col gap-3 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <Badge
                variant={auditActionTone(log.action)}
                className="text-[10px] font-semibold"
              >
                {auditActionLabel(log.action)}
              </Badge>
              <Badge variant="outline" className="font-mono text-[10px]">
                {log.action}
              </Badge>
              <Badge variant="secondary" className="text-[10px]">
                {auditTargetLabel(log.targetType)}
              </Badge>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="flex flex-col gap-0.5">
                <span className="text-[10px] font-semibold uppercase text-muted-foreground">
                  Người thực hiện
                </span>
                <span className="font-medium text-foreground">
                  {log.actorUsername || "—"}
                </span>
                <span className="text-[11px] text-muted-foreground">
                  {log.actorEmail || "—"}
                </span>
              </div>

              <div className="flex flex-col gap-0.5">
                <span className="text-[10px] font-semibold uppercase text-muted-foreground">
                  Đối tượng
                </span>
                <span className="font-medium text-foreground">
                  {log.targetLabel || "—"}
                </span>
                <span className="font-mono text-[10px] text-muted-foreground">
                  {log.targetId || "—"}
                </span>
              </div>

              <div className="flex flex-col gap-0.5">
                <span className="text-[10px] font-semibold uppercase text-muted-foreground">
                  Địa chỉ IP
                </span>
                <span className="font-mono text-[11px] text-foreground">
                  {log.ipAddress || "—"}
                </span>
              </div>

              <div className="flex flex-col gap-0.5">
                <span className="text-[10px] font-semibold uppercase text-muted-foreground">
                  Mã bản ghi
                </span>
                <span className="truncate font-mono text-[10px] text-muted-foreground">
                  {log.id}
                </span>
              </div>
            </div>

            <div className="flex flex-col gap-0.5">
              <span className="text-[10px] font-semibold uppercase text-muted-foreground">
                Chi tiết
              </span>
              <p className="whitespace-pre-wrap border border-border bg-muted/20 p-2 text-[11px] text-foreground">
                {log.detail || "—"}
              </p>
            </div>

            <div className="flex flex-col gap-0.5">
              <span className="text-[10px] font-semibold uppercase text-muted-foreground">
                Trình duyệt / thiết bị
              </span>
              <p className="whitespace-pre-wrap break-all border border-border bg-muted/20 p-2 text-[10px] text-muted-foreground">
                {log.userAgent || "—"}
              </p>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default AuditLogDetailDialog;
