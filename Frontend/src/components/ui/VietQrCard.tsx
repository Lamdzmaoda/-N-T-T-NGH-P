import { QrCode } from "lucide-react";

interface VietQrCardProps {
  qrUrl: string;
  amount: number;
}

export function VietQrCard({
  qrUrl,
  amount,
}: VietQrCardProps) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-lg border border-border bg-muted/30 p-4">
      <div className="flex items-center gap-1.5">
        <QrCode className="size-4 text-primary" />

        <span className="text-xs font-medium text-foreground">
          Quét mã VietQR để chuyển khoản
        </span>
      </div>

      <img
        key={qrUrl}
        src={qrUrl}
        alt={`Mã VietQR chuyển khoản ${amount.toLocaleString("vi-VN")} đồng`}
        className="aspect-square w-52 max-w-full rounded-md border border-border object-contain"
      />

      <p className="text-lg font-bold tabular-nums text-primary">
        {amount.toLocaleString("vi-VN")} ₫
      </p>

      <p className="text-center text-xs leading-relaxed text-muted-foreground">
        Kiểm tra người nhận và số tiền trước khi chuyển khoản.
      </p>
    </div>
  );
}