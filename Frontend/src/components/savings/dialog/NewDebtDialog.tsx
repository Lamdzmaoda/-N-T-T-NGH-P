import { Controller, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import type { z } from "zod";
import { Input } from "@/components/ui/input";
import { Field as UiField, FieldGroup, FieldLabel } from "@/components/ui/field";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { newDebtSchema } from "@/schemas/debt";
import { useDebtStore } from "@/stores/useDebtStore";
import { ActionDialog, AmountField, Field, WalletField } from "../shared";
import BankSelect from "./BankSelect";

export default function NewDebtDialog({ ownerId, close }: { ownerId: string; close: () => void }) {
  const createDebt = useDebtStore((state) => state.createDebt);
  const { control, register, handleSubmit, formState: { errors, isSubmitting } } = useForm<z.infer<typeof newDebtSchema>>({
    resolver: zodResolver(newDebtSchema),
    defaultValues: {
      type: "TERM_LOAN", name: "", lenderName: "", principal: "", initial: "",
      monthlyPayment: "", interestRate: "0", dueDate: "", nextPaymentDate: "", disburse: false, disbursementWalletId: "", note: "", bankName: "", bankAccount: "", bankAccountName: "",
    },
  });
  const type = useWatch({ control, name: "type" });
  const disburse = useWatch({ control, name: "disburse" });
  const credit = type === "CREDIT_LINE";
  const initial = useWatch({ control, name: "initial" });
  const needsWallet = !credit && disburse && (initial === "" || Number(initial) > 0);

  const submit = handleSubmit(async (values) => {
    const initialAmount = Number(values.initial || values.principal);
    await createDebt(ownerId, {
      name: values.name,
      lenderName: values.lenderName,
      type: values.type,
      principalAmount: Number(values.principal),
      interestRate: Number(values.interestRate),
      monthlyPayment: values.monthlyPayment ? Number(values.monthlyPayment) : undefined,
      nextPaymentDate: values.nextPaymentDate || undefined,
      initialRemainingAmount: values.initial ? Number(values.initial) : undefined,
      dueDate: values.dueDate || undefined,
      note: values.note || undefined,
      bankName: values.bankName || undefined,
      bankAccount: values.bankAccount || undefined,
      bankAccountName: values.bankAccountName || undefined,
      disbursementWalletId: values.type === "TERM_LOAN" && values.disburse && initialAmount > 0
        ? values.disbursementWalletId : undefined,
      disburseToWallet: values.type === "CREDIT_LINE" ? undefined : values.disburse,
    });
    toast.success("Đã thêm khoản nợ.");
    close();
  });

  return (
    <ActionDialog title="Thêm khoản nợ" description="Ghi lại khoản bạn đi vay hoặc hạn mức tín dụng đang dùng."
      onSubmit={submit} pending={isSubmitting} onClose={close} action="Thêm khoản nợ">
      <div data-tour="debt-field-type">
        <Field label="Loại khoản nợ" error={errors.type?.message}>
          {(props) => (
            <NativeSelect {...props} {...register("type")} className="w-full">
              <NativeSelectOption value="TERM_LOAN">Khoản vay cố định</NativeSelectOption>
              <NativeSelectOption value="CREDIT_LINE">Hạn mức tín dụng</NativeSelectOption>
            </NativeSelect>
          )}
        </Field>
      </div>
      <div data-tour="debt-field-name" className="grid gap-4">
        <Field label="Tên khoản nợ" error={errors.name?.message}>
          {(props) => <Input {...props} {...register("name")} maxLength={120} />}
        </Field>
        <Field label="Bên cho vay" error={errors.lenderName?.message}>
          {(props) => <Input {...props} {...register("lenderName")} maxLength={100} />}
        </Field>
      </div>
      <div data-tour="debt-field-amounts">
        <FieldGroup className="grid gap-4 sm:grid-cols-2">
          <AmountField label={credit ? "Hạn mức (₫)" : "Tiền gốc (₫)"} name="principal" control={control} />
          <AmountField label="Dư nợ ban đầu (tùy chọn)" name="initial" control={control} />
          <Field label="Lãi suất (%/năm)" error={errors.interestRate?.message}>
            {(props) => <Input {...props} {...register("interestRate")} type="number" min="0" max="500" step="any" />}
          </Field>
          <Field label="Hạn tất toán (tùy chọn)" error={errors.dueDate?.message}>
            {(props) => <Input {...props} {...register("dueDate")} type="date" />}
          </Field>
        </FieldGroup>
      </div>
      <div data-tour="debt-field-monthly">
        <AmountField label="Phải trả mỗi tháng (gốc và lãi, tùy chọn)" name="monthlyPayment" control={control} />
      </div>
      <Field label="Ngày trả kỳ tiếp theo (tùy chọn)" error={errors.nextPaymentDate?.message}>
        {(props) => <Input {...props} {...register("nextPaymentDate")} type="date" />}
      </Field>
      {!credit && (
        <UiField orientation="horizontal">
          <input id="debt-disburse" type="checkbox" {...register("disburse")} />
          <FieldLabel htmlFor="debt-disburse">Đưa tiền vay vào ví để chi tiêu</FieldLabel>
        </UiField>
      )}
      {needsWallet && (
        <WalletField label="Ví nhận tiền vay" registration={register("disbursementWalletId")}
          error={errors.disbursementWalletId?.message} disbursement />
      )}
      <Field label="Ghi chú (tùy chọn)" error={errors.note?.message}>
        {(props) => <Input {...props} {...register("note")} />}
      </Field>
      <Controller control={control} name="bankName" render={({ field }) => <BankSelect value={field.value} onChange={field.onChange} />} />
      <Field label="Số tài khoản (tùy chọn)">{(props) => <Input {...props} {...register("bankAccount")} />}</Field>
      <Field label="Tên chủ tài khoản (tùy chọn)">{(props) => <Input {...props} {...register("bankAccountName")} />}</Field>
    </ActionDialog>
  );
}
