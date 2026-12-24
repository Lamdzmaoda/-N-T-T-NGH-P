import { useEffect } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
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
import { MoneyInput } from "@/components/ui/money-input";
import { useBudgetStore } from "@/stores/useBudgetStore";
import { useCategoryStore } from "@/stores/useCategoryStore";

const getCurrentMonthPeriod = () => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
};
// Kiểm tra dữ liệu trước khi gửi. Mức tối thiểu khớp với BudgetRequest của backend.
const budgetSchema = z.object({
  categoryId: z.string().min(1, "Chọn danh mục chi tiêu."),
  amount: z
    .number({
      error: (issue) =>
        issue.input === undefined || Number.isNaN(issue.input)
          ? "Vui lòng nhập số tiền."
          : "Vui lòng nhập số hợp lệ.",
    })
    .int("Nhập số tiền nguyên.")
    .min(1000, "Hạn mức tối thiểu là 1.000 ₫."),
  period: z
    .string()
    .regex(/^[1-9][0-9]{3}-(0[1-9]|1[0-2])$/, "Chọn tháng áp dụng hợp lệ.")
    .refine(
      (value) => value >= getCurrentMonthPeriod(),
      "Không thể tạo ngân sách cho tháng đã qua.",
    ),
});

type BudgetFormValues = z.infer<typeof budgetSchema>;

interface BudgetCreateDialogProps {
  period: string;
  onClose: () => void;
  onCreated: (period: string) => void;
}

export default function BudgetCreateDialog({
  period,
  onClose,
  onCreated,
}: BudgetCreateDialogProps) {
  const currentMonthPeriod = getCurrentMonthPeriod();
  const initialPeriod = period >= currentMonthPeriod ? period : currentMonthPeriod;
  const createBudget = useBudgetStore((state) => state.createBudget);
  const { categories, loading, fetchAllCategories } = useCategoryStore();
  const expenseCategories = categories.filter(
    (category) => category.type === "EXPENSE" && category.isActive !== false,
  );

  const {
    control,
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<BudgetFormValues>({
    resolver: zodResolver(budgetSchema),
    defaultValues: { categoryId: "", period: initialPeriod },
  });

  useEffect(() => {
    void fetchAllCategories();
  }, [fetchAllCategories]);

  const onSubmit = async (values: BudgetFormValues) => {
    // Trình chọn tháng trả YYYY-MM. API nhận tháng và năm thành hai trường.
    const [year, month] = values.period.split("-").map(Number);
    const created = await createBudget({
      categoryId: values.categoryId,
      amount: values.amount,
      month,
      year,
    });

    // Giữ form mở khi lưu lỗi để người dùng sửa dữ liệu và thử lại.
    if (created) onCreated(values.period);
  };

  return (
    <Dialog open onOpenChange={(open) => { if (!open && !isSubmitting) onClose(); }}>
      <DialogContent className="rounded-xl p-6 sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Tạo ngân sách</DialogTitle>
          <DialogDescription>Đặt hạn mức cho một danh mục chi tiêu theo tháng.</DialogDescription>
        </DialogHeader>

        <form className="space-y-4" noValidate onSubmit={handleSubmit(onSubmit)}>
          <div data-tour="budget-field-category" className="grid gap-1.5">
            <label htmlFor="budget-category" className="text-sm font-medium">Danh mục</label>
            <select
              id="budget-category"
              className="h-9 rounded-md border border-input bg-background px-3 text-sm"
              disabled={loading}
              aria-invalid={Boolean(errors.categoryId)}
              aria-describedby="budget-category-message"
              {...register("categoryId")}
            >
              <option value="">{loading ? "Đang tải danh mục…" : "Chọn danh mục chi tiêu"}</option>
              {expenseCategories.map((category) => (
                <option key={category.id} value={category.id}>{category.name}</option>
              ))}
            </select>
            <p id="budget-category-message" className={errors.categoryId ? "text-destructive" : "text-muted-foreground"}>
              {errors.categoryId?.message ?? (!loading && expenseCategories.length === 0
                ? "Bạn cần có ít nhất một danh mục chi tiêu đang hoạt động."
                : "")}
            </p>
          </div>

          <div data-tour="budget-field-amount" className="grid gap-1.5">
            <label htmlFor="budget-amount" className="text-sm font-medium">Hạn mức (₫)</label>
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
                              id="budget-amount"
                              placeholder="Ví dụ: 500.000"
                              aria-invalid={Boolean(errors.amount)}
                              aria-describedby="budget-amount-message"
                />
              )}
            />
            <p id="budget-amount-message" className="text-destructive">{errors.amount?.message}</p>
          </div>

          <div data-tour="budget-field-period" className="grid gap-1.5">
            <label htmlFor="budget-period" className="text-sm font-medium">Tháng áp dụng</label>
            <Input
              id="budget-period"
              type="month"
              aria-invalid={Boolean(errors.period)}
              aria-describedby="budget-period-message"
              {...register("period")}
            />
            <p id="budget-period-message" className="text-destructive">{errors.period?.message}</p>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" disabled={isSubmitting} onClick={onClose}>Hủy bỏ</Button>
            <Button type="submit" data-tour="budget-field-submit" disabled={isSubmitting || loading || expenseCategories.length === 0}>
              {isSubmitting ? "Đang lưu…" : "Hoàn tất"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
