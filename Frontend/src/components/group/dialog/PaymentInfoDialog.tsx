import { useEffect } from "react";
import { z } from "zod";
import { useForm } from "react-hook-form";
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
import type { GroupMemberPaymentInfoInput } from "@/types/group";

const POPULAR_BANKS = ["MB", "VCB", "TCB", "ACB", "BIDV", "VPB", "TPB", "VIB"];

const paymentInfoSchema = z.object({
  bankName: z.string().trim().min(2, "Nhập mã ngân hàng (VD: MB, VCB, TCB)").max(32),
  bankAccount: z.string().trim().min(4, "Nhập số tài khoản").max(32),
  bankAccountName: z.string().trim().max(100).optional(),
});

export function PaymentInfoDialog({
  open,
  onOpenChange,
  initialValues,
  onSubmit,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialValues?: Partial<GroupMemberPaymentInfoInput>;
  onSubmit: (data: GroupMemberPaymentInfoInput) => Promise<boolean>;
}) {
  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<z.infer<typeof paymentInfoSchema>>({
    resolver: zodResolver(paymentInfoSchema),
    defaultValues: {
      bankName: initialValues?.bankName ?? "",
      bankAccount: initialValues?.bankAccount ?? "",
      bankAccountName: initialValues?.bankAccountName ?? "",
    },
  });

  useEffect(() => {
    if (open) {
      reset({
        bankName: initialValues?.bankName ?? "",
        bankAccount: initialValues?.bankAccount ?? "",
        bankAccountName: initialValues?.bankAccountName ?? "",
      });
    }
  }, [open, initialValues, reset]);

  const bankNameVal = watch("bankName")?.trim();
  const bankAccountVal = watch("bankAccount")?.trim();
  const bankAccountNameVal = watch("bankAccountName")?.trim();

  const previewQrUrl =
    bankNameVal && bankNameVal.length >= 2 && bankAccountVal && bankAccountVal.length >= 4
      ? `https://img.vietqr.io/image/${encodeURIComponent(bankNameVal)}-${encodeURIComponent(bankAccountVal)}-compact2.png${
          bankAccountNameVal ? `?accountName=${encodeURIComponent(bankAccountNameVal)}` : ""
        }`
      : null;

  const handleSave = async (values: z.infer<typeof paymentInfoSchema>) => {
    const ok = await onSubmit(values);
    if (ok) onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Tài khoản VietQR nhận tiền</DialogTitle>
          <DialogDescription>
            Thành viên khác sẽ thấy mã QR của bạn khi cần hoàn trả công nợ.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit(handleSave)} className="flex flex-col gap-3">
          <div className="flex flex-col gap-1.5">
            <Label>Mã ngân hàng (BIN / Viết tắt Napas)</Label>
            <Input {...register("bankName")} placeholder="Ví dụ: MB, VCB, TCB, ACB..." />
            <div className="flex flex-wrap gap-1.5 pt-0.5">
              {POPULAR_BANKS.map((code) => (
                <Button
                  key={code}
                  type="button"
                  size="sm"
                  variant={bankNameVal?.toUpperCase() === code ? "default" : "outline"}
                  className="h-6 px-2 text-xs"
                  onClick={() => setValue("bankName", code, { shouldValidate: true })}
                >
                  {code}
                </Button>
              ))}
            </div>
            {errors.bankName && <p className="text-xs text-destructive">{errors.bankName.message}</p>}
          </div>

          <div className="flex flex-col gap-1.5">
            <Label>Số tài khoản</Label>
            <Input {...register("bankAccount")} placeholder="Ví dụ: 0123456789" />
            {errors.bankAccount && (
              <p className="text-xs text-destructive">{errors.bankAccount.message}</p>
            )}
          </div>

          <div className="flex flex-col gap-1.5">
            <Label>Tên chủ tài khoản (không dấu)</Label>
            <Input {...register("bankAccountName")} placeholder="NGUYEN VAN A" />
          </div>

          {previewQrUrl && (
            <div className="flex flex-col items-center gap-1.5 rounded-lg border border-border bg-muted/30 p-3">
              <span className="text-xs font-medium text-muted-foreground">
                Xem trước mã VietQR của bạn
              </span>
              <img
                src={previewQrUrl}
                alt="Xem trước VietQR"
                className="h-44 w-44 rounded-md border border-border bg-card object-contain p-1"
              />
            </div>
          )}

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