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
import type { ExpenseGroupInvitationPreview, GroupMemberPaymentInfoInput } from "@/types/group";
import { groupService } from "@/services/groupService";
import { getErrorMessage } from "@/lib/errorHandler";


const paymentInfoSchema = z.object({
  bankName: z.string().trim().min(2, "Nhập mã ngân hàng (VD: MB, VCB, TCB)").max(32),
  bankAccount: z.string().trim().min(4, "Nhập số tài khoản").max(32),
  bankAccountName: z.string().max(100).optional(),
});

export function PaymentInfoDialog({
  open,
  onOpenChange,
  onSubmit,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (data: GroupMemberPaymentInfoInput) => Promise<boolean>;
}) {
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<z.infer<typeof paymentInfoSchema>>({
    resolver: zodResolver(paymentInfoSchema),
    defaultValues: { bankName: "", bankAccount: "", bankAccountName: "" },
  });

  const handleSave = async (values: z.infer<typeof paymentInfoSchema>) => {
    const ok = await onSubmit(values);
    if (ok) onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Tài khoản VietQR nhận tiền</DialogTitle>
          <DialogDescription>Thành viên khác sẽ thấy mã QR của bạn khi cần hoàn trả công nợ.</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit(handleSave)} className="flex flex-col gap-3">
          <div className="flex flex-col gap-1.5">
            <Label>Mã ngân hàng (BIN / Viết tắt Napas)</Label>
            <Input {...register("bankName")} placeholder="Ví dụ: MB, VCB, TCB, ACB..." />
            {errors.bankName && <p className="text-xs text-destructive">{errors.bankName.message}</p>}
          </div>
          <div className="flex flex-col gap-1.5">
            <Label>Số tài khoản</Label>
            <Input {...register("bankAccount")} placeholder="Ví dụ: 0123456789" />
            {errors.bankAccount && <p className="text-xs text-destructive">{errors.bankAccount.message}</p>}
          </div>
          <div className="flex flex-col gap-1.5">
            <Label>Tên chủ tài khoản (không dấu)</Label>
            <Input {...register("bankAccountName")} placeholder="NGUYEN VAN A" />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Hủy
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting && <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />}
              Lưu VietQR
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}