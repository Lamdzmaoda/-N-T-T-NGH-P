import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { z } from "zod";
import { editDebtSchema } from "@/schemas/debt";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import type { Debt } from "@/services/debtService";
import { useDebtStore } from "@/stores/useDebtStore";
import { ActionDialog, AmountField, Field } from "../shared";
import BankSelect from "./BankSelect";

export default function EditDebtDialog({ ownerId, debt, close }: { ownerId: string; debt: Debt; close: () => void }) {
  const update = useDebtStore((state) => state.updateDebt);
  const schema = editDebtSchema(debt);
  const { register, control, handleSubmit, formState: { errors, isSubmitting } } = useForm<z.infer<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: debt.name, lenderName: debt.lenderName, principal: String(debt.principalAmount),
      interestRate: String(debt.interestRate), monthlyPayment: String(debt.monthlyPayment ?? ""),
      dueDate: debt.dueDate ?? "", nextPaymentDate: debt.nextPaymentDate ?? "", note: debt.note ?? "", bankName: debt.bankName ?? "",
      bankAccount: debt.bankAccount ?? "", bankAccountName: debt.bankAccountName ?? "",
    },
  });
  const submit = handleSubmit(async ({ principal, interestRate, monthlyPayment, dueDate, nextPaymentDate, ...values }) => {
    await update(ownerId, debt.id, {
      ...values, interestRate: Number(interestRate), dueDate: dueDate || undefined,
      principalAmount: debt.type === "CREDIT_LINE" ? Number(principal) : undefined,
      monthlyPayment: monthlyPayment ? Number(monthlyPayment) : undefined,
      clearMonthlyPayment: monthlyPayment === "",
      nextPaymentDate: nextPaymentDate || undefined,
      clearNextPaymentDate: nextPaymentDate === "",
    });
    toast.success("Đã cập nhật khoản nợ.");
    close();
  });
  return (
    <ActionDialog title="Chỉnh sửa khoản nợ" description="Cập nhật thông tin khoản vay và tài khoản thanh toán." onSubmit={submit} onClose={close} pending={isSubmitting} action="Lưu thay đổi">
      <Field label="Tên khoản nợ" error={errors.name?.message}>{(props) => <Input {...props} {...register("name")} maxLength={120} />}</Field>
      <Field label="Bên cho vay" error={errors.lenderName?.message}>{(props) => <Input {...props} {...register("lenderName")} maxLength={100} />}</Field>
      {debt.type === "CREDIT_LINE" && <AmountField label="Hạn mức tín dụng (₫)" name="principal" control={control} />}
      <AmountField label="Phải trả mỗi tháng (gốc và lãi, tùy chọn)" name="monthlyPayment" control={control} />
      <Field label="Ngày trả kỳ tiếp theo (tùy chọn)" error={errors.nextPaymentDate?.message}>
        {(props) => <Input {...props} {...register("nextPaymentDate")} type="date" />}
      </Field>
      <Field label="Lãi suất (%/năm)" error={errors.interestRate?.message}>{(props) => <Input {...props} {...register("interestRate")} type="number" min="0" max="500" step="any" />}</Field>
      <Field label="Hạn tất toán" error={errors.dueDate?.message}>{(props) => <Input {...props} {...register("dueDate")} type="date" />}</Field>
      <Controller control={control} name="bankName" render={({ field }) => <BankSelect value={field.value} onChange={field.onChange} />} />
      <Field label="Số tài khoản" error={errors.bankAccount?.message}>{(props) => <Input {...props} {...register("bankAccount")} />}</Field>
      <Field label="Tên chủ tài khoản" error={errors.bankAccountName?.message}>{(props) => <Input {...props} {...register("bankAccountName")} />}</Field>
      <Field label="Ghi chú" error={errors.note?.message}>{(props) => <Input {...props} {...register("note")} />}</Field>
    </ActionDialog>
  );
}
