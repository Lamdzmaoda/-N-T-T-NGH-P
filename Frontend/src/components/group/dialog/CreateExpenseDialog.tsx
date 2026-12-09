import { useEffect, useMemo } from "react";
import { z } from "zod";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, Sparkles } from "lucide-react";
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
import { MoneyInput } from "@/components/ui/money-input";
import { cn } from "@/lib/utils";
import type { GroupBalance, GroupExpenseInput } from "@/types/group";

const createExpenseSchema = z
  .object({
    name: z.string().trim().min(1, "Vui lòng nhập tên khoản chi").max(120),
    spentOn: z.string().min(1, "Chọn ngày chi"),
    amount: z
      .number()
      .int("Nhập số tiền nguyên")
      .min(1, "Tổng tiền phải lớn hơn 0"),
    splitMode: z.enum(["EQUAL", "EXACT"]),
    selectedMemberIds: z
      .array(z.string())
      .min(1, "Chọn ít nhất 1 thành viên chia tiền"),
    exactAmounts: z.record(z.string(), z.number().nonnegative()),
  })
  .superRefine((data, ctx) => {
    if (data.splitMode === "EXACT") {
      let sum = 0;
      for (const id of data.selectedMemberIds) {
        const val = data.exactAmounts[id] ?? 0;
        if (val <= 0) {
          ctx.addIssue({
            code: "custom",
            path: ["selectedMemberIds"],
            message: "Mỗi thành viên được chọn phải có số tiền lớn hơn 0",
          });
          return;
        }
        sum += val;
      }
      if (sum !== data.amount) {
        ctx.addIssue({
          code: "custom",
          path: ["selectedMemberIds"],
          message: `Tổng phần chia (${sum.toLocaleString("vi-VN")} ₫) chưa khớp tổng tiền (${data.amount.toLocaleString("vi-VN")} ₫)`,
        });
      }
    }
  });

function computeEqualShares(
  totalAmount: number,
  memberIds: string[],
): Record<string, number> {
  if (totalAmount <= 0 || memberIds.length === 0) return {};
  const sorted = [...memberIds].sort();
  const base = Math.floor(totalAmount / sorted.length);
  const remainder = totalAmount % sorted.length;
  const map: Record<string, number> = {};
  sorted.forEach((id, idx) => {
    map[id] = idx < remainder ? base + 1 : base;
  });
  return map;
}

export function CreateExpenseDialog({
  open,
  onOpenChange,
  members,
  onSubmit,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  members: GroupBalance[];
  onSubmit: (data: GroupExpenseInput) => Promise<boolean>;
}) {
  const {
    register,
    control,
    handleSubmit,
    watch,
    setValue,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<z.infer<typeof createExpenseSchema>>({
    resolver: zodResolver(createExpenseSchema),
    defaultValues: {
      name: "",
      spentOn: new Date().toISOString().slice(0, 10),
      amount: 0,
      splitMode: "EQUAL",
      selectedMemberIds: members.map((m) => m.memberId),
      exactAmounts: {},
    },
  });
  
  useEffect(() => {
    if (open) {
      reset({
        name: "",
        spentOn: new Date().toISOString().slice(0, 10),
        amount: 0,
        splitMode: "EQUAL",
        selectedMemberIds: members.map((m) => m.memberId),
        exactAmounts: {},
      });
    }
  }, [open, members, reset]);

  const totalAmount = watch("amount") || 0;
  const splitMode = watch("splitMode");
  const selectedIds = watch("selectedMemberIds");
  const exactAmounts = watch("exactAmounts");

  const equalPreviewMap = useMemo(
    () => computeEqualShares(totalAmount, selectedIds),
    [totalAmount, selectedIds],
  );

  const exactSum = selectedIds.reduce((sum, id) => {
    const val = exactAmounts[id];
    return sum + (Number.isFinite(val) ? val : 0);
  }, 0);
  const remaining = totalAmount - exactSum;

  const toggleMember = (memberId: string) => {
    const next = selectedIds.includes(memberId)
      ? selectedIds.filter((id) => id !== memberId)
      : [...selectedIds, memberId];
    setValue("selectedMemberIds", next, { shouldValidate: true });
  };

  const applyEqualTemplate = () => {
    const shares = computeEqualShares(totalAmount, selectedIds);
    const next = { ...exactAmounts };
    for (const id of selectedIds) {
      next[id] = shares[id] ?? 0;
    }
    setValue("exactAmounts", next, { shouldValidate: true });
  };

  const fillRemainingForMember = (memberId: string) => {
    if (remaining <= 0) return;
    const raw = exactAmounts[memberId];
    const current = Number.isFinite(raw) ? raw : 0;
    setValue(
      "exactAmounts",
      { ...exactAmounts, [memberId]: current + remaining },
      { shouldValidate: true },
    );
  };

  const handleSave = async (values: z.infer<typeof createExpenseSchema>) => {
    const ok = await onSubmit({
      requestId: crypto.randomUUID(),
      name: values.name,
      spentOn: values.spentOn,
      amount: values.amount,
      splitMode: values.splitMode,
      shares: values.selectedMemberIds.map((memberId) => ({
        memberId,
        amount:
          values.splitMode === "EXACT"
            ? values.exactAmounts[memberId]
            : undefined,
      })),
    });
    if (ok) onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Thêm khoản chi nhóm</DialogTitle>
          <DialogDescription>
            Bạn là người trả tiền cho khoản chi này và chia cho các thành viên
            được chọn.
          </DialogDescription>
        </DialogHeader>

        <form
          onSubmit={handleSubmit(handleSave)}
          className="flex flex-col gap-3"
        >
          <div className="flex flex-col gap-1.5">
            <Label>Tên khoản chi</Label>
            <Input
              {...register("name")}
              placeholder="Ví dụ: Lẩu tối, Vé cáp treo..."
            />
            {errors.name && (
              <p className="text-xs text-destructive">{errors.name.message}</p>
            )}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <Label>Tổng tiền (₫)</Label>
              <Controller
                name="amount"
                control={control}
                render={({ field }) => (
                  <MoneyInput
                    asNumber
                    value={field.value}
                    onValueChange={field.onChange}
                    placeholder="0"
                  />
                )}
              />
              {errors.amount && (
                <p className="text-xs text-destructive">
                  {errors.amount.message}
                </p>
              )}
            </div>

            <div className="flex flex-col gap-1.5">
              <Label>Ngày chi</Label>
              <Input type="date" {...register("spentOn")} />
              {errors.spentOn && (
                <p className="text-xs text-destructive">
                  {errors.spentOn.message}
                </p>
              )}
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <Label>Cách chia</Label>
            <div className="grid grid-cols-2 gap-2">
              <Button
                type="button"
                size="sm"
                variant={splitMode === "EQUAL" ? "default" : "outline"}
                onClick={() =>
                  setValue("splitMode", "EQUAL", { shouldValidate: true })
                }
              >
                Chia đều
              </Button>
              <Button
                type="button"
                size="sm"
                variant={splitMode === "EXACT" ? "default" : "outline"}
                onClick={() =>
                  setValue("splitMode", "EXACT", { shouldValidate: true })
                }
              >
                Tùy chỉnh từng người
              </Button>
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Label>Thành viên chịu chi phí</Label>
              {splitMode === "EXACT" &&
                totalAmount > 0 &&
                selectedIds.length > 0 && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={applyEqualTemplate}
                  >
                    <Sparkles className="mr-1 h-3 w-3" />
                    Chia đều làm mẫu
                  </Button>
                )}
            </div>

            {splitMode === "EXACT" && totalAmount > 0 && (
              <div className="rounded-md border border-border bg-muted/40 px-3 py-1.5 text-xs">
                {remaining === 0 ? (
                  <span className="font-medium text-primary">
                    Đã khớp tổng tiền
                  </span>
                ) : remaining > 0 ? (
                  <span className="text-muted-foreground">
                    Còn lại cần chia:{" "}
                    <strong className="text-foreground">
                      {remaining.toLocaleString("vi-VN")} ₫
                    </strong>
                  </span>
                ) : (
                  <span className="font-medium text-destructive">
                    Đang vượt tổng tiền{" "}
                    {Math.abs(remaining).toLocaleString("vi-VN")} ₫
                  </span>
                )}
              </div>
            )}

            <div className="flex max-h-52 flex-col gap-2 overflow-y-auto rounded-lg border border-border p-3">
              {members.map((m) => {
                const checked = selectedIds.includes(m.memberId);
                const equalShare = equalPreviewMap[m.memberId] ?? 0;

                return (
                  <div
                    key={m.memberId}
                    className="flex items-center justify-between gap-2"
                  >
                    <label className="flex cursor-pointer items-center gap-2 text-sm text-foreground">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleMember(m.memberId)}
                      />
                      <span>{m.displayName}</span>
                    </label>

                    {checked && splitMode === "EQUAL" && (
                      <span
                        className={cn(
                          "text-xs font-medium",
                          equalShare > 0
                            ? "text-foreground"
                            : "text-muted-foreground",
                        )}
                      >
                        {equalShare.toLocaleString("vi-VN")} ₫
                      </span>
                    )}

                    {checked && splitMode === "EXACT" && (
                      <div className="flex items-center gap-1.5">
                        <div className="w-32">
                          <MoneyInput
                            asNumber
                            value={
                              Number.isFinite(exactAmounts[m.memberId]) &&
                              exactAmounts[m.memberId] > 0
                                ? exactAmounts[m.memberId]
                                : undefined
                            }
                            onValueChange={(val) =>
                              setValue(
                                "exactAmounts",
                                {
                                  ...exactAmounts,
                                  [m.memberId]: Number.isFinite(val) ? val : 0,
                                },
                                { shouldValidate: true },
                              )
                            }
                            placeholder="0"
                          />
                        </div>
                        {remaining > 0 && (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => fillRemainingForMember(m.memberId)}
                            title={`Bù thêm ${remaining.toLocaleString("vi-VN")} ₫`}
                          >
                            Bù
                          </Button>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {errors.selectedMemberIds && (
              <p className="text-xs text-destructive">
                {errors.selectedMemberIds.message}
              </p>
            )}
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Hủy
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting && (
                <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />
              )}
              Lưu khoản chi
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
