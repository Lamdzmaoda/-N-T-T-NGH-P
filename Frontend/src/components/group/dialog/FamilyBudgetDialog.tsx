import { useState } from "react";
import axios from "axios";
import { z } from "zod";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { MoneyInput } from "@/components/ui/money-input";
import { getErrorMessage } from "@/lib/errorHandler";
import { familyService } from "@/services/familyService";
import { labels, type FamilyBudget } from "@/types/family";

const schema = z.object({
  amount: z.number({ message: "Nhập số tiền" }).int("Nhập số nguyên").positive("Hạn mức phải lớn hơn 0").max(999999999999999, "Hạn mức tối đa 15 chữ số"),
});

export function FamilyBudgetDialog({ id, row, close, refresh }: {
  id: string; row: FamilyBudget; close: () => void; refresh: () => void;
}) {
  const identity = row.budgetId && row.version != null ? { budgetId: row.budgetId, version: row.version } : undefined;
  const [busy, setBusy] = useState(false);
  const { control, handleSubmit, formState: { errors } } = useForm<z.infer<typeof schema>>({
    resolver: zodResolver(schema), defaultValues: { amount: row.amount ?? 0 },
  });

  async function run(action: () => Promise<void>) {
    setBusy(true);
    try {
      await action();
      toast.success("Đã cập nhật ngân sách");
      close();
      refresh();
    } catch (err) {
      if (axios.isAxiosError(err) && err.response?.status === 409) {
        toast.error("Ngân sách đã thay đổi. Hãy kiểm tra số mới trước khi sửa.");
        close();
        refresh();
      } else toast.error(getErrorMessage(err, "Không thể cập nhật ngân sách"));
    } finally { setBusy(false); }
  }

  return (
    <Dialog open onOpenChange={open => { if (!open && !busy) close(); }}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>{labels[row.familyCategory]}</DialogTitle>
          <DialogDescription>Hạn mức tháng {row.month.split("-").reverse().join("/")}</DialogDescription>
        </DialogHeader>
        <form className="grid gap-4" onSubmit={handleSubmit(({ amount }) =>
          run(() => familyService.saveBudget(id, row, amount, identity))
        )}>
          <Label htmlFor="family-amount">Hạn mức (₫)</Label>
          <Controller name="amount" control={control} render={({ field }) => (
            <MoneyInput asNumber id="family-amount" name={field.name} ref={field.ref}
              value={field.value} onBlur={field.onBlur} onValueChange={field.onChange} aria-invalid={!!errors.amount} />
          )} />
          {errors.amount && <p className="text-xs text-destructive">{errors.amount.message}</p>}
          <DialogFooter>
            {identity && <Button type="button" variant="ghost" className="text-destructive max-md:w-full max-md:justify-start" disabled={busy}
              onClick={() => {
                if (window.confirm("Gỡ hạn mức tháng này? Các khoản chi vẫn được giữ lại."))
                  void run(() => familyService.removeBudget(id, row, identity));
              }}>Gỡ hạn mức</Button>}
            <Button type="button" variant="outline" className="max-md:mr-auto" disabled={busy} onClick={close}>Hủy</Button>
            <Button disabled={busy} type="submit">Lưu</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
