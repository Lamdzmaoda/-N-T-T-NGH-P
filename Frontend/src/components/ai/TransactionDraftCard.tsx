import { useEffect, useMemo, useState } from "react";
import { z } from "zod";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { AlertTriangle, CheckCircle2, Loader2, X } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { MoneyInput } from "@/components/ui/money-input";
import { useTransactionWallets } from "@/hooks/useTransactionWallets";
import { getErrorMessage } from "@/lib/errorHandler";
import { transactionService } from "@/services/transactionService";
import { useCategoryStore } from "@/stores/useCategoryStore";
import { useWalletStore } from "@/stores/useWalletStore";
import type { TransactionDraftDto } from "@/types/ai";

const draftSchema = z.object({
  type: z.enum(["EXPENSE", "INCOME"]),
  amount: z.number().min(1000, "Số tiền tối thiểu 1.000 ₫"),
  walletId: z.string().min(1, "Vui lòng chọn ví"),
  categoryId: z.string().min(1, "Vui lòng chọn danh mục"),
  transactionDate: z.string().min(1, "Vui lòng chọn thời gian"),
  note: z.string().max(255, "Ghi chú tối đa 255 ký tự").optional(),
});

type DraftFormValues = z.infer<typeof draftSchema>;

interface TransactionDraftCardProps {
  draft: TransactionDraftDto;
  onSaved?: () => void;
  onDismiss?: () => void;
}

function toDatetimeLocalValue(iso?: string): string {
  if (!iso) {
    const now = new Date();
    const offset = now.getTimezoneOffset() * 60000;
    return new Date(now.getTime() - offset).toISOString().slice(0, 16);
  }
  return iso.slice(0, 16);
}

export default function TransactionDraftCard({
  draft,
  onSaved,
  onDismiss,
}: TransactionDraftCardProps) {
  const [saved, setSaved] = useState(false);
  const { result: walletResult } = useTransactionWallets(true);
  const wallets = walletResult?.data;
  const loadingWallets = walletResult === undefined;
  const { categories, fetchAllCategories } = useCategoryStore();
  const { fetchMyWallets, fetchTotalBalance } = useWalletStore();

  useEffect(() => {
    fetchAllCategories();
  }, [fetchAllCategories]);

  const {
    register,
    control,
    handleSubmit,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<DraftFormValues>({
    resolver: zodResolver(draftSchema),
    defaultValues: {
      type: draft.type === "INCOME" ? "INCOME" : "EXPENSE",
      amount: Number(draft.amount || 0),
      walletId: draft.walletId ?? "",
      categoryId: draft.categoryId ?? "",
      transactionDate: toDatetimeLocalValue(draft.transactionDate),
      note: draft.note ?? "",
    },
  });

  const selectedType = watch("type");
  const filteredCategories = useMemo(
    () => categories.filter((c) => !c.type || c.type === selectedType),
    [categories, selectedType]
  );

  useEffect(() => {
    if (!watch("walletId") && wallets && wallets.length > 0) {
      setValue("walletId", wallets[0].id);
    }
  }, [wallets, setValue, watch]);

  useEffect(() => {
    if (!watch("categoryId") && filteredCategories.length > 0) {
      setValue("categoryId", filteredCategories[0].id);
    }
  }, [filteredCategories, setValue, watch]);

  const onSubmit = async (values: DraftFormValues) => {
    try {
      const normalizedDate =
        values.transactionDate.length === 16
          ? `${values.transactionDate}:00`
          : values.transactionDate;

      await transactionService.createTransaction({
        type: values.type,
        amount: values.amount,
        walletId: values.walletId,
        categoryId: values.categoryId,
        transactionDate: normalizedDate,
        note: values.note?.trim() || undefined,
      });

      await Promise.all([fetchMyWallets(), fetchTotalBalance()]);
      setSaved(true);
      toast.success("Đã lưu giao dịch vào sổ thu chi.");
      onSaved?.();
    } catch (error) {
      toast.error(getErrorMessage(error, "Không thể lưu giao dịch."));
    }
  };

  if (saved) {
    return (
      <Card className="border-border bg-card">
        <CardContent className="flex items-center gap-2 py-3 text-sm text-foreground">
          <CheckCircle2 className="h-4 w-4 text-primary" />
          <span>Giao dịch đã được ghi nhận thành công.</span>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border-border bg-card shadow-xs">
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
        <div className="flex items-center gap-2">
          <CardTitle className="text-sm font-semibold text-card-foreground">
            Bản nháp giao dịch từ AI
          </CardTitle>
          <Badge variant={selectedType === "EXPENSE" ? "destructive" : "secondary"}>
            {selectedType === "EXPENSE" ? "Chi tiêu" : "Thu nhập"}
          </Badge>
        </div>
        {onDismiss && (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={onDismiss}
            aria-label="Đóng bản nháp"
          >
            <X className="h-4 w-4" />
          </Button>
        )}
      </CardHeader>

      <form onSubmit={handleSubmit(onSubmit)}>
        <CardContent className="grid gap-3 sm:grid-cols-2">
          {draft.sufficientBalance === false && (
            <div className="sm:col-span-2 flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 p-2.5 text-xs text-destructive">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{draft.warningMessage || "Số dư ví có thể không đủ cho giao dịch này."}</span>
            </div>
          )}

          <div className="space-y-1.5">
            <Label>Số tiền (₫)</Label>
            <Controller
              name="amount"
              control={control}
              render={({ field }) => (
                <MoneyInput
                  asNumber
                  value={field.value}
                  onValueChange={(val) => field.onChange(val)}
                  placeholder="0"
                />
              )}
            />
            {errors.amount && (
              <p className="text-xs text-destructive">{errors.amount.message}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label>Ví thực hiện</Label>
            <select
              {...register("walletId")}
              disabled={loadingWallets}
              className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm text-foreground"
            >
              <option value="">-- Chọn ví --</option>
              {(wallets ?? []).map((w) => (
                <option key={w.id} value={w.id}>
                  {w.name}
                </option>
              ))}
            </select>
            {errors.walletId && (
              <p className="text-xs text-destructive">{errors.walletId.message}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label>Danh mục</Label>
            <select
              {...register("categoryId")}
              className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm text-foreground"
            >
              <option value="">-- Chọn danh mục --</option>
              {filteredCategories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            {errors.categoryId && (
              <p className="text-xs text-destructive">{errors.categoryId.message}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label>Thời gian</Label>
            <Input type="datetime-local" {...register("transactionDate")} />
            {errors.transactionDate && (
              <p className="text-xs text-destructive">{errors.transactionDate.message}</p>
            )}
          </div>

          <div className="space-y-1.5 sm:col-span-2">
            <Label>Ghi chú</Label>
            <Input
              {...register("note")}
              placeholder="Ví dụ: Ăn phở sáng, Grab..."
            />
            {errors.note && (
              <p className="text-xs text-destructive">{errors.note.message}</p>
            )}
          </div>
        </CardContent>

        <CardFooter className="flex justify-end gap-2 pt-3">
          {onDismiss && (
            <Button type="button" variant="outline" size="sm" onClick={onDismiss}>
              Bỏ qua
            </Button>
          )}
          <Button type="submit" size="sm" disabled={isSubmitting}>
            {isSubmitting && <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />}
            Xác nhận lưu
          </Button>
        </CardFooter>
      </form>
    </Card>
  );
}