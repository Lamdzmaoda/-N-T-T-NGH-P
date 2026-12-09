import { z } from "zod";
import {  useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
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
import { useState } from "react";
import type { ExpenseGroupInvitationPreview } from "@/types/group";
import { groupService } from "@/services/groupService";
import { getErrorMessage } from "@/lib/errorHandler";
import { useTransactionWallets } from "@/hooks/useTransactionWallets";

const confirmSettlementSchema = z.object({
  toWalletId: z.string().optional(),
});

export function ConfirmSettlementDialog({
  open,
  onOpenChange,
  onConfirm,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: (toWalletId?: string) => Promise<boolean>;
}) {
  const { result: walletResult } = useTransactionWallets(open);
  const wallets = (walletResult?.data ?? []).filter((w) => w.type !== "CREDIT");

  const {
    register,
    handleSubmit,
    formState: { isSubmitting },
  } = useForm<z.infer<typeof confirmSettlementSchema>>({
    resolver: zodResolver(confirmSettlementSchema),
    defaultValues: { toWalletId: "" },
  });

  const handleSave = async (values: z.infer<typeof confirmSettlementSchema>) => {
    const ok = await onConfirm(values.toWalletId || undefined);
    if (ok) onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Xác nhận đã nhận tiền</DialogTitle>
          <DialogDescription>
            Chọn ví của bạn để tự động cộng số tiền vừa nhận (hoặc bỏ trống nếu chỉ ghi sổ nhóm).
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit(handleSave)} className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <Label>Ví nhận tiền của bạn (tùy chọn)</Label>
            <select
              {...register("toWalletId")}
              className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm text-foreground"
            >
              <option value="">Không cộng vào ví</option>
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
              Xác nhận đã nhận
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}