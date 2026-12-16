import { useRef, useState } from "react";
import { ImagePlus, Loader2, ScanLine } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { cn } from "@/lib/utils";
import type { AiQuotaResponse } from "@/types/ai";

interface AiReceiptScannerCardProps {
  quota: AiQuotaResponse | null;
  isScanning: boolean;
  disabled: boolean;
  onScanReceipt: (file: File) => Promise<unknown>;
  compact?: boolean;
}

export default function AiReceiptScannerCard({
  quota,
  isScanning,
  disabled,
  onScanReceipt,
  compact = false,
}: AiReceiptScannerCardProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [selectedName, setSelectedName] = useState<string | null>(null);

  const processFile = async (file?: File) => {
    if (!file || isScanning || disabled) return;
    setSelectedName(file.name);
    await onScanReceipt(file);
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    await processFile(file);
  };

  const handleDrop = async (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    await processFile(file);
  };

  return (
    <Card className="rounded-xl border border-border bg-card shadow-xs">
      {!compact && <CardHeader className="flex flex-row items-start justify-between gap-2 pb-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <ScanLine className="h-4 w-4" />
          </div>
          <div className="flex flex-col gap-0.5">
            <CardTitle className="text-sm font-semibold text-card-foreground">
              Quét hóa đơn thông minh
            </CardTitle>
            <CardDescription className="text-xs">
              Tải hoặc kéo thả ảnh hóa đơn để AI tự bóc tách giao dịch
            </CardDescription>
          </div>
        </div>
        {quota && (
          <Badge variant="outline">
            {quota.dailyScanRemaining}/{quota.dailyScanLimit} lượt
          </Badge>
        )}
      </CardHeader>}

      <CardContent>
        {compact && quota && <p className="mb-3 text-sm text-muted-foreground">Còn {quota.dailyScanRemaining}/{quota.dailyScanLimit} lượt quét hôm nay.</p>}
        <input
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="hidden"
          onChange={handleFileChange}
        />

        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          className={cn(
            "flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed p-6 text-center transition-colors",
            isDragging
              ? "border-primary bg-accent"
              : "border-border bg-muted/40"
          )}
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-background text-muted-foreground ring-1 ring-border">
            {isScanning ? (
              <Loader2 className="h-5 w-5 animate-spin text-primary" />
            ) : (
              <ImagePlus className="h-5 w-5" />
            )}
          </div>

          <div className="flex flex-col gap-1">
            <p className="text-sm font-medium text-foreground">
              {isScanning
                ? "Đang phân tích hóa đơn..."
                : compact ? "Ảnh hóa đơn" : "Kéo thả ảnh vào đây"}
            </p>
            <p className="text-xs text-muted-foreground">
              {selectedName
                ? `Tệp gần nhất: ${selectedName}`
                : "Hỗ trợ JPG, PNG, WEBP tối đa 5MB"}
            </p>
          </div>

          <Button
            type="button"
            variant="outline"
            size="sm"
            className={compact ? "h-11 w-full" : undefined}
            disabled={isScanning || disabled}
            onClick={() => fileInputRef.current?.click()}
          >
            Chọn ảnh hóa đơn
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
