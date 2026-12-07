import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import { MoneyInput } from "@/components/ui/money-input";
import { getErrorMessage } from "@/lib/errorHandler";
import { budgetService } from "@/services/budgetService";
import type { BudgetProgressResponse } from "@/types/budget";

const editSchema = z.object({
  amount: z
    .number({
      error: (issue) =>
        issue.input === undefined || Number.isNaN(issue.input)
          ? "Vui lòng nhập số tiền."
          : "Vui lòng nhập số hợp lệ.",
    })
    .int("Nhập số tiền nguyên.")
    .min(1000, "Hạn mức tối thiểu là 1.000 ₫."),
});

type EditValues = z.infer<typeof editSchema>;

interface BudgetManageDialogProps {
  budget: BudgetProgressResponse;
  action: "edit" | "delete";
  onClose: () => void;
  onSaved: () => void;
}

export default function BudgetManageDialog({ budget, action, onClose, onSaved }: BudgetManageDialogProps) {
  const [deleting, setDeleting] = useState(false);
  const isEdit = action === "edit";
  const {
    control,
    handleSubmit, formState: { errors, isSubmitting },
  } = useForm<EditValues>({
    resolver: zodResolver(editSchema),
    defaultValues: { amount: budget.limit },
  });
  const pending = isSubmitting || deleting;

  const saveLimit = async ({ amount }: EditValues) => {
    try {
      // Backend chỉ đổi số tiền, nhưng DTO hiện tại vẫn yêu cầu categoryId.
      await budgetService.updateBudget(budget.id, { amount, categoryId: budget.categoryId });
      toast.success("Đã cập nhật hạn mức");
      onSaved();
    } catch (error) {
      toast.error(getErrorMessage(error, "Không thể cập nhật hạn mức"));
    }
  };

  const confirmDelete = async () => {
    setDeleting(true);
    try {
      // API đánh dấu xóa mềm. Chờ backend xác nhận trước khi đóng hộp thoại.
      await budgetService.deleteBudget(budget.id);
      toast.success("Đã xóa ngân sách");
      onSaved();
    } catch (error) {
      toast.error(getErrorMessage(error, "Không thể xóa ngân sách"));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <Dialog open onOpenChange={(open) => { if (!open && !pending) onClose(); }}>
      <DialogContent className="rounded-xl p-6 sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{isEdit ? "Sửa hạn mức" : "Xóa ngân sách"}</DialogTitle>
          <DialogDescription>
            {isEdit
              ? `Cập nhật hạn mức cho danh mục ${budget.categoryName}.`
              : `Xóa ngân sách của danh mục ${budget.categoryName} khỏi danh sách?`}
          </DialogDescription>
        </DialogHeader>
        {isEdit ? (
          <form className="space-y-4" noValidate onSubmit={handleSubmit(saveLimit)}>
            <div className="grid gap-1.5">
              <label htmlFor="budget-edit-amount" className="text-sm font-medium">Hạn mức (₫)</label>
              <Controller
                control={control}
                name="amount"
                render={({ field }) => (
                  <MoneyInput
                    asNumber
                    name={field.name}
                    ref={field.ref}
                    value={field.value}
                    onBlur={field.onBlur}
                    onValueChange={field.onChange}
                                  id="budget-edit-amount"
                                  aria-invalid={Boolean(errors.amount)}
                                  aria-describedby="budget-edit-amount-message"
                  />
                )}
              />
              <p id="budget-edit-amount-message" className="text-destructive">{errors.amount?.message}</p>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" disabled={pending} onClick={onClose}>Hủy bỏ</Button>
              <Button type="submit" disabled={pending}>{pending ? "Đang lưu…" : "Lưu thay đổi"}</Button>
            </DialogFooter>
          </form>
        ) : (
          <DialogFooter>
            <Button type="button" variant="outline" disabled={pending} onClick={onClose}>Hủy bỏ</Button>
            <Button type="button" variant="destructive" disabled={pending} onClick={() => void confirmDelete()}>
              {pending ? "Đang xóa…" : "Xóa ngân sách"}
            </Button>
          </DialogFooter>
        )}
      </DialogContent>
    </Dialog>
  );
}
