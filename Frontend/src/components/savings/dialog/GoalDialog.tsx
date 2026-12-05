import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { z } from "zod";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { getGoalSchema, type GoalAction } from "@/schemas/savings";
import { useSavingStore } from "@/stores/useSavingsStore";
import { money } from "../helpers";
import { GoalAppearancePicker } from "../GoalAppearance";
import { ActionDialog, AmountField, Field, LoadMessage, WalletField } from "../shared";

export default function GoalDialog({ action, linkedWalletIds, goalsError, retryGoals, close }: {
  action: GoalAction;
  linkedWalletIds?: ReadonlySet<string>;
  goalsError?: string;
  retryGoals: () => void;
  close: () => void;
}) {
  const goal = "goal" in action ? action.goal : undefined;
  const type = action.type;
  const [icon, setIcon] = useState(goal?.icon || "piggy-bank");
  const [color, setColor] = useState(goal?.color || "#10B981");
  const submitting = useSavingStore((state) => state.submitting);
  const { control, register, handleSubmit, formState: { errors, isSubmitting } } = useForm<z.infer<ReturnType<typeof getGoalSchema>>>({
    resolver: zodResolver(getGoalSchema(action, linkedWalletIds)),
    defaultValues: {
      name: type === "edit" ? goal?.name ?? "" : "",
      amount: type === "edit" ? String(goal?.targetAmount ?? "") : "",
      initial: "",
      walletId: "",
      targetDate: type === "edit" ? goal?.targetDate ?? "" : "",
      note: "",
    },
  });
  const initialText = useWatch({ control, name: "initial" });
  const isGoalForm = type === "create" || type === "edit";
  const remove = type === "remove";
  const isDeposit = type === "deposit";
  const needsRefund = remove && (goal?.currentAmount ?? 0) > 0;
  const needsWallet = needsRefund || isDeposit || type === "withdraw"
    || (type === "create" && Number(initialText) > 0);
  const title = {
    create: "Tạo mục tiêu",
    edit: "Sửa mục tiêu",
    deposit: "Nạp thêm tiền",
    withdraw: "Rút tiền",
    remove: "Xóa mục tiêu",
  }[type];

  const submit = handleSubmit(async (values) => {
    const { createGoal, updateGoal, depositGoal, withdrawGoal, deleteGoal } = useSavingStore.getState();
    const amount = Number(values.amount);
    let saved: boolean;
    switch (action.type) {
      case "create": {
        const initial = Number(values.initial);
        saved = await createGoal({
          name: values.name,
          targetAmount: amount,
          icon,
          color,
          targetDate: values.targetDate || undefined,
          initialAmount: initial || undefined,
          sourceWalletId: initial ? values.walletId : undefined,
        });
        break;
      }
      case "edit":
        saved = await updateGoal(action.goal.id, { name: values.name, targetAmount: amount, icon, color, targetDate: values.targetDate || null });
        break;
      case "deposit":
      case "withdraw": {
        const transfer = action.type === "deposit" ? depositGoal : withdrawGoal;
        saved = await transfer(action.goal.id, { amount, walletId: values.walletId, note: values.note || undefined });
        break;
      }
      case "remove":
        saved = await deleteGoal(action.goal.id, values.walletId || undefined);
        break;
    }
    if (saved) {
      toast.success("Đã cập nhật mục tiêu tiết kiệm.");
      close();
    }
  });

  const walletField = needsWallet && (linkedWalletIds ? (
    <WalletField
      label={needsRefund ? "Ví nhận số dư" : type === "withdraw" ? "Ví nhận tiền" : "Ví nguồn"}
      registration={register("walletId")}
      error={errors.walletId?.message}
      excludedId={goal?.walletId}
      excludedIds={linkedWalletIds}
    />
  ) : (
    <LoadMessage error={goalsError} retry={retryGoals} loadingText="Đang tải thông tin ví liên kết…" />
  ));

  return (
    <ActionDialog title={title} description={action.type === "withdraw"
      ? action.goal.name + " · Số dư " + money(action.goal.currentAmount)
      : goal?.name ?? "Đặt số tiền đích cho kế hoạch của bạn."}
      onSubmit={submit} pending={isSubmitting || submitting} onClose={close}
      action={title} destructive={remove} blocked={needsWallet && !linkedWalletIds}>
      {isGoalForm ? <>
        <Field label="Tên mục tiêu" error={errors.name?.message}>
          {(props) => <Input {...props} {...register("name")} maxLength={100} />}
        </Field>
        <AmountField label="Số tiền mục tiêu (₫)" name="amount" control={control} />
        <GoalAppearancePicker icon={icon} color={color} onIconChange={setIcon} onColorChange={setColor} />
        <Field label="Ngày mục tiêu (tùy chọn)" error={errors.targetDate?.message}>
          {(props) => <Input {...props} {...register("targetDate")} type="date" />}
        </Field>
        {type === "create" && <>
          <AmountField label="Nạp ban đầu (tùy chọn)" name="initial" control={control} />
          {walletField}
        </>}
      </> : remove ? <>
        <p className="text-sm text-foreground">{needsRefund
          ? "Số dư " + money(goal?.currentAmount ?? 0) + " sẽ được chuyển về ví bạn chọn."
          : "Mục tiêu sẽ được xóa khỏi danh sách."}</p>
        {walletField}
      </> : <>
        {walletField}
        <AmountField label="Số tiền (₫)" name="amount" control={control} />
        <Field label="Ghi chú (tùy chọn)" error={errors.note?.message}>
          {(props) => <Input {...props} {...register("note")} />}
        </Field>
      </>}
    </ActionDialog>
  );
}
