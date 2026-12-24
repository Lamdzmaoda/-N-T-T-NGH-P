import { useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import { ImagePlus, Loader2, ScanLine, X } from "lucide-react";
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
  quota?: AiQuotaResponse | null;
  isScanning: boolean;
  disabled: boolean;
  onScanReceipt: (file: File) => Promise<unknown>;
  compact?: boolean;
}

export default function AiReceiptScannerCard({
  isScanning,
  disabled,
  onScanReceipt,
  compact = false,
}: AiReceiptScannerCardProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [selectedName, setSelectedName] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const clearPreview = () => {
    setPreviewUrl(null);
    setSelectedName(null);
  };

  const processFile = async (file?: File) => {
    if (!file || isScanning || disabled) return;
    setSelectedName(file.name);
    setPreviewUrl(URL.createObjectURL(file));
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
      </CardHeader>}

      <CardContent>
        <input
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="hidden"
          onChange={handleFileChange}
        />

        <motion.div
          animate={{ scale: isDragging ? 1.015 : 1 }}
          transition={{ type: "spring", stiffness: 360, damping: 24 }}
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          className={cn(
            "flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed p-5 text-center transition-colors",
            isDragging
              ? "border-primary bg-primary/10 ring-2 ring-primary/25"
              : "border-border bg-muted/40"
          )}
        >
          {previewUrl ? (
            <div className="relative w-full overflow-hidden rounded-lg border border-border bg-background">
              <img
                src={previewUrl}
                alt={selectedName || "Ảnh hóa đơn đang phân tích"}
                className={cn(
                  "mx-auto max-h-56 w-full object-contain transition-opacity",
                  isScanning && "opacity-45"
                )}
              />
              {isScanning && (
                <>
                  <motion.div
                    aria-hidden="true"
                    initial={{ y: "-100%" }}
                    animate={{ y: "450%" }}
                    transition={{
                      repeat: Infinity,
                      repeatType: "reverse",
                      duration: 1.4,
                      ease: "easeInOut",
                    }}
                    className="pointer-events-none absolute inset-x-0 top-0 h-12 bg-gradient-to-b from-transparent via-primary/35 to-primary/10 border-b-2 border-primary"
                  />
                  <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-background/40 backdrop-blur-[1px]">
                    <Loader2 className="h-6 w-6 animate-spin text-primary" />
                    <span className="rounded-md bg-background/85 px-2.5 py-1 text-xs font-medium text-foreground shadow-xs">
                      Đang phân tích ảnh...
                    </span>
                  </div>
                </>
              )}
              {!isScanning && (
                <button
                  type="button"
                  onClick={clearPreview}
                  aria-label="Xóa ảnh xem trước"
                  className="absolute top-2 right-2 flex h-7 w-7 cursor-pointer items-center justify-center rounded-full bg-background/90 text-muted-foreground shadow-sm ring-1 ring-border transition-colors hover:text-foreground"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          ) : (
            <motion.div
              animate={{ y: isDragging ? -3 : 0, scale: isDragging ? 1.08 : 1 }}
              transition={{ type: "spring", stiffness: 360, damping: 20 }}
              className="flex h-10 w-10 items-center justify-center rounded-full bg-background text-muted-foreground ring-1 ring-border"
            >
              {isScanning ? (
                <Loader2 className="h-5 w-5 animate-spin text-primary" />
              ) : (
                <ImagePlus className="h-5 w-5" />
              )}
            </motion.div>
          )}

          <div className="flex flex-col gap-1">
            <p className="text-sm font-medium text-foreground">
              {isScanning
                ? "Đang phân tích hóa đơn..."
                : previewUrl
                  ? "Ảnh đã tải lên"
                  : compact ? "Ảnh hóa đơn" : "Kéo thả ảnh vào đây"}
            </p>
            <p className="text-xs text-muted-foreground">
              {selectedName
                ? `Tệp: ${selectedName}`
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
            {previewUrl ? "Chọn ảnh khác" : "Chọn ảnh hóa đơn"}
          </Button>
        </motion.div>
      </CardContent>
    </Card>
  );
}
