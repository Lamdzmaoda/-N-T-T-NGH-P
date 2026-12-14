import { QrCode } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

import type { GroupSettlement } from "@/types/group";
import { VietQrCard } from "@/components/ui/VietQrCard";

interface SettlementQrDialogProps {
  settlement: GroupSettlement;
  receiverName: string;
}

export function SettlementQrDialog({
  settlement,
  receiverName,
}: SettlementQrDialogProps) {
  if (
    !settlement.vietQrUrl ||
    settlement.status !== "PENDING"
  ) {
    return null;
  }

  return (
    <Dialog>
      <DialogTrigger
        render={
          <Button
            type="button"
            variant="outline"
            size="sm"
          />
        }
      >
        <QrCode className="mr-1 size-3.5" />
        QR
      </DialogTrigger>

      <DialogContent className="max-h-dvh overflow-y-auto sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>
            Thanh toán công nợ
          </DialogTitle>

          <DialogDescription>
            Quét mã VietQR để chuyển khoản cho người nhận.
          </DialogDescription>
        </DialogHeader>

        <VietQrCard
          qrUrl={settlement.vietQrUrl}
          amount={settlement.amount}
        />

        <div className="flex flex-col gap-3 text-sm">
          <div className="flex items-center justify-between gap-3">
            <span className="text-muted-foreground">
              Người nhận
            </span>

            <span className="break-words text-right font-medium text-foreground">
              {receiverName}
            </span>
          </div>

          <div className="flex items-center justify-between gap-3">
            <span className="text-muted-foreground">
              Trạng thái
            </span>

            <Badge variant="secondary">
              Chờ duyệt
            </Badge>
          </div>
        </div>

        <DialogFooter>
          <DialogClose
            render={
              <Button type="button" variant="outline" />
            }
          >
            Đóng
          </DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}