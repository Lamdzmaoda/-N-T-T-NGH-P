import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import type { z } from "zod";
import { Input } from "@/components/ui/input";
import { getGoalSchema, type GoalAction } from "@/schemas/savings";
import { useSavingsStore } from "@/stores/useSavingsStore";
import { money } from "../helpers";
import { ActionDialog, AmountField, Field, LoadMessage, WalletField } from "../shared";

export default function GoalDialog({ action, ownerId, linkedWalletIds, goalsError, retryGoals, close, saved }: {
  action: GoalAction;
  ownerId: string;
  linkedWalletIds?: ReadonlySet<string>;
  goalsError?: string;
  retryGoals: () => void;
  close: () => void;
  saved: () => void;
}) {
  const goal = "goal" in action ? action.goal : undefined;
  const type = action.type;
  const saveGoal = useSavingsStore((state) => state.saveGoal);
  const { control, register, handleSubmit, formState: { errors, isSubmitting } } = useForm<z.infer<ReturnType<typeof getGoalSchema>>>({
    resolver: zodResolver(getGoalSchema(action, linkedWalletIds)),
    defaultValues: {
      name: type === "edit" ? goal?.name ?? "" : "",
      amount: type === "edit" ? String(goal?.targetAmount ?? "") : "",
      initial: "",
      walletId: "",
      targetDate: "",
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
    const amount = Number(values.amount);
    switch (action.type) {
      case "create": {
        const initial = Number(values.initial);
        await saveGoal(ownerId, {
          type: "create",
          input: {
            name: values.name, targetAmount: amount, targetDate: values.targetDate || undefined,
            initialAmount: initial || undefined, sourceWalletId: initial ? values.walletId : undefined,
          },
        });
        break;
      }
      case "edit":
        await saveGoal(ownerId, { type: "edit", id: action.goal.id, input: { name: values.name, targetAmount: amount } });
        break;
      case "deposit":
      case "withdraw":
        await saveGoal(ownerId, {
          type: action.type, id: action.goal.id,
          input: { amount, walletId: values.walletId, note: values.note || undefined },
        });
        break;
      case "remove":
        await saveGoal(ownerId, { type: "remove", id: action.goal.id, destinationWalletId: values.walletId || undefined });
        break;
    }
    toast.success("Đã cập nhật mục tiêu tiết kiệm.");
    saved();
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
    <ActionDialog title={title} description={goal?.name ?? "Đặt số tiền đích cho kế hoạch của bạn."}
      onSubmit={submit} pending={isSubmitting} onClose={close}
      action={title} destructive={remove} blocked={needsWallet && !linkedWalletIds}>
      {isGoalForm ? <>
        <Field label="Tên mục tiêu" error={errors.name?.message}>
          {(props) => <Input {...props} {...register("name")} maxLength={100} />}
        </Field>
        <AmountField label="Số tiền mục tiêu (₫)" name="amount" control={control} />
        {type === "create" && <>
          <Field label="Ngày mục tiêu (tùy chọn)" error={errors.targetDate?.message}>
            {(props) => <Input {...props} {...register("targetDate")} type="date" />}
          </Field>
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
