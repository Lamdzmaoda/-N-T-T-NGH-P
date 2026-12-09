import { z } from "zod";
import {  Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, QrCode } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useEffect } from "react";
import type { GroupBalance, GroupExpenseInput, GroupSettlementInput } from "@/types/group";
import { MoneyInput } from "@/components/ui/money-input";
import { useTransactionWallets } from "@/hooks/useTransactionWallets";


const settlementSchema = z.object({
  toMemberId: z.string().min(1, "Chọn người nhận hoàn trả"),
  amount: z.number().int("Nhập số tiền nguyên").min(1, "Số tiền phải lớn hơn 0"),
  fromWalletId: z.string().optional(),
});

export function CreateSettlementDialog({
  open,
  onOpenChange,
  members,
  preset,
  onSubmit,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  members: GroupBalance[];
  preset?: { toMemberId: string; amount: number; vietQrUrl?: string | null } | null;
  onSubmit: (data: GroupSettlementInput) => Promise<boolean>;
}) {
  
  const { result: walletResult } = useTransactionWallets(open);
  const wallets = (walletResult?.data ?? []).filter((w) => w.type !== "CREDIT");

  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<z.infer<typeof settlementSchema>>({
    resolver: zodResolver(settlementSchema),
    defaultValues: {
      toMemberId: preset?.toMemberId ?? "",
      amount: preset?.amount ?? 0,
      fromWalletId: "",
    },
  });

  useEffect(() => {
    if (open) {
      reset({
        toMemberId: preset?.toMemberId ?? "",
        amount: preset?.amount ?? 0,
        fromWalletId: "",
      });
    }
  }, [open, preset, reset]);

  const handleSave = async (values: z.infer<typeof settlementSchema>) => {
    const ok = await onSubmit({
      requestId: crypto.randomUUID(),
      toMemberId: values.toMemberId,
      amount: values.amount,
      fromWalletId: values.fromWalletId || undefined,
    });
    if (ok) onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Gửi hoàn trả công nợ</DialogTitle>
          <DialogDescription>
            Quét mã VietQR (nếu có) và gửi xác nhận để người nhận duyệt.
          </DialogDescription>
        </DialogHeader>

        {preset?.vietQrUrl && (
          <div className="flex flex-col items-center gap-2 rounded-lg border border-border bg-muted/30 p-3">
            <div className="flex items-center gap-1.5 text-xs font-medium text-foreground">
              <QrCode className="h-4 w-4 text-primary" />
              <span>Quét mã VietQR để chuyển khoản</span>
            </div>
            <img
              src={preset.vietQrUrl}
              alt="VietQR hoàn trả nhóm"
              className="h-48 w-48 rounded-md border border-border object-contain"
            />
          </div>
        )}

        <form onSubmit={handleSubmit(handleSave)} className="flex flex-col gap-3">
          <div className="flex flex-col gap-1.5">
            <Label>Người nhận tiền</Label>
            <select
              {...register("toMemberId")}
              className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm text-foreground"
            >
              <option value="">-- Chọn người nhận --</option>
              {members
                .filter((m) => m.netAmount > 0)
                .map((m) => (
                  <option key={m.memberId} value={m.memberId}>
                    {m.displayName} (+{m.netAmount.toLocaleString("vi-VN")} ₫)
                  </option>
                ))}
            </select>
            {errors.toMemberId && <p className="text-xs text-destructive">{errors.toMemberId.message}</p>}
          </div>

          <div className="flex flex-col gap-1.5">
            <Label>Số tiền hoàn trả (₫)</Label>
            <Controller
              name="amount"
              control={control}
              render={({ field }) => (
                <MoneyInput asNumber value={field.value} onValueChange={field.onChange} placeholder="0" />
              )}
            />
            {errors.amount && <p className="text-xs text-destructive">{errors.amount.message}</p>}
          </div>

          <div className="flex flex-col gap-1.5">
            <Label>Trừ từ ví của bạn khi được duyệt (tùy chọn)</Label>
            <select
              {...register("fromWalletId")}
              className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm text-foreground"
            >
              <option value="">Không liên kết ví</option>
              {wallets.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.name} ({w.balance.toLocaleString("vi-VN")} ₫)
                </option>
              ))}
            </select>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Hủy
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting && <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />}
              Gửi yêu cầu hoàn trả
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}