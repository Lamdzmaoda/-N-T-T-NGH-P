import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import type { z } from "zod";
import { Input } from "@/components/ui/input";
import { getRepaymentSchema } from "@/schemas/debt";
import type { Debt } from "@/services/debtService";
import { savingsService } from "@/services/savingsService";
import { useDebtStore } from "@/stores/useDebtStore";
import { money, useRequest } from "../helpers";
import { ActionDialog, AmountField, Field, LoadMessage, WalletField } from "../shared";

export default function RepaymentDialog({ ownerId, debt, close }: { ownerId: string; debt: Debt; close: () => void }) {
  const repayDebt = useDebtStore((state) => state.repayDebt);
  const { result: goalsResult, refresh: refreshGoals } = useRequest(
    savingsService.getSavings,
    "Không thể tải thông tin ví liên kết với mục tiêu tiết kiệm.",
  );
  const linkedWalletIds = goalsResult?.data
    ? new Set(goalsResult.data.map((goal) => goal.walletId))
    : undefined;

  const { control, register, handleSubmit, formState: { errors, isSubmitting } } = useForm<z.infer<ReturnType<typeof getRepaymentSchema>>>({
    resolver: zodResolver(getRepaymentSchema(debt, linkedWalletIds)),
    defaultValues: { principal: "", interest: "", walletId: "", note: "", paymentMethod: "", repaymentDate: "" },
  });
  const submit = handleSubmit(async (values) => {
    await repayDebt(ownerId, debt.id, {
      principalPaid: Number(values.principal),
      interestPaid: Number(values.interest),
      paymentWalletId: values.walletId,
      note: values.note || undefined,
      paymentMethod: values.paymentMethod || undefined,
      repaymentDate: values.repaymentDate ? values.repaymentDate + ":00" : undefined,
    });
    toast.success("Đã ghi nhận trả nợ.");
    close();
  });

  return (
    <ActionDialog title="Ghi nhận trả nợ" description={"Dư nợ của " + debt.name + " là " + money(debt.remainingAmount) + "."}
      onSubmit={submit} pending={isSubmitting} onClose={close}
      action="Ghi nhận" blocked={!linkedWalletIds}>
      {linkedWalletIds ? (
        <WalletField label="Ví thanh toán" registration={register("walletId")} error={errors.walletId?.message}
          excludedId={debt.walletId} excludedIds={linkedWalletIds} />
      ) : (
        <LoadMessage error={goalsResult?.error} retry={refreshGoals} loadingText="Đang tải thông tin ví liên kết…" />
      )}
      <AmountField label="Tiền trả gốc (₫)" name="principal" control={control} />
      <AmountField label="Tiền trả lãi (₫)" name="interest" control={control} />
      <Field label="Thời điểm trả (tùy chọn)">{(props) => <Input {...props} {...register("repaymentDate")} type="datetime-local" />}</Field>
      <Field label="Phương thức thanh toán (tùy chọn)">{(props) => <Input {...props} {...register("paymentMethod")} placeholder="Ví dụ: Chuyển khoản" />}</Field>
      <Field label="Ghi chú (tùy chọn)" error={errors.note?.message}>
        {(props) => <Input {...props} {...register("note")} />}
      </Field>
    </ActionDialog>
  );
}
