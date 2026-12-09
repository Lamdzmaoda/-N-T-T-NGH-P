import { Controller, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import type { z } from "zod";
import { Input } from "@/components/ui/input";
import { Field as UiField, FieldGroup, FieldLabel } from "@/components/ui/field";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { newDebtSchema } from "@/schemas/debt";
import { useDebtStore } from "@/stores/useDebtStore";
import { walletService } from "@/services/walletService";
import { useRequest } from "../helpers";
import { ActionDialog, AmountField, Field, LoadMessage } from "../shared";
import BankSelect from "./BankSelect";

export default function NewDebtDialog({ ownerId, close }: { ownerId: string; close: () => void }) {
  const createDebt = useDebtStore((state) => state.createDebt);
  const { control, register, handleSubmit, formState: { errors, isSubmitting } } = useForm<z.infer<typeof newDebtSchema>>({
    resolver: zodResolver(newDebtSchema),
    defaultValues: {
      type: "TERM_LOAN", name: "", lenderName: "", principal: "", initial: "",
      interestRate: "0", dueDate: "", disburse: false, disbursementWalletId: "", note: "", bankName: "", bankAccount: "", bankAccountName: "",
    },
  });
  const type = useWatch({ control, name: "type" });
  const credit = type === "CREDIT_LINE";
  const disburse = useWatch({ control, name: "disburse" });
  const initial = useWatch({ control, name: "initial" });
  const needsWallet = !credit && disburse && (initial === "" || Number(initial) > 0);
  const { result: walletResult, refresh: refreshWallets } = useRequest(walletService.getMyWallet, "Không thể tải danh sách ví.");
  const eligibleWallets = walletResult?.data?.filter((wallet) => wallet.type !== "CREDIT" && wallet.type !== "SAVING");

  const submit = handleSubmit(async (values) => {
    if (needsWallet && !eligibleWallets?.some((wallet) => wallet.id === values.disbursementWalletId)) {
      throw new Error("Ví nhận tiền không còn khả dụng. Vui lòng chọn ví khác.");
    }
    await createDebt(ownerId, {
      name: values.name,
      lenderName: values.lenderName,
      type: values.type,
      principalAmount: Number(values.principal),
      interestRate: Number(values.interestRate),
      initialRemainingAmount: values.initial ? Number(values.initial) : undefined,
      dueDate: values.dueDate || undefined,
      note: values.note || undefined,
      bankName: values.bankName || undefined,
      bankAccount: values.bankAccount || undefined,
      bankAccountName: values.bankAccountName || undefined,
      disburseToWallet: values.type === "CREDIT_LINE" ? undefined : values.disburse,
      disbursementWalletId: needsWallet ? values.disbursementWalletId : undefined,
    });
    toast.success("Đã thêm khoản nợ.");
    close();
  });

  return (
    <ActionDialog title="Thêm khoản nợ" description="Ghi lại khoản bạn đi vay hoặc hạn mức tín dụng đang dùng."
      onSubmit={submit} pending={isSubmitting} onClose={close} action="Thêm khoản nợ">
      <Field label="Loại khoản nợ" error={errors.type?.message}>
        {(props) => (
          <NativeSelect {...props} {...register("type")} className="w-full">
            <NativeSelectOption value="TERM_LOAN">Khoản vay cố định</NativeSelectOption>
            <NativeSelectOption value="CREDIT_LINE">Hạn mức tín dụng</NativeSelectOption>
          </NativeSelect>
        )}
      </Field>
      <Field label="Tên khoản nợ" error={errors.name?.message}>
        {(props) => <Input {...props} {...register("name")} maxLength={120} />}
      </Field>
      <Field label="Bên cho vay" error={errors.lenderName?.message}>
        {(props) => <Input {...props} {...register("lenderName")} maxLength={100} />}
      </Field>
      <FieldGroup className="grid gap-4 sm:grid-cols-2">
        <AmountField label={credit ? "Hạn mức (₫)" : "Tiền gốc (₫)"} name="principal" control={control} />
        <AmountField label="Dư nợ ban đầu (tùy chọn)" name="initial" control={control} />
        <Field label="Lãi suất (%/năm)" error={errors.interestRate?.message}>
          {(props) => <Input {...props} {...register("interestRate")} type="number" min="0" max="500" step="any" />}
        </Field>
        <Field label="Hạn trả (tùy chọn)" error={errors.dueDate?.message}>
          {(props) => <Input {...props} {...register("dueDate")} type="date" />}
        </Field>
      </FieldGroup>
      {!credit && (
        <UiField orientation="horizontal">
          <input id="debt-disburse" type="checkbox" {...register("disburse")} />
          <FieldLabel htmlFor="debt-disburse">Đưa tiền vay vào ví để chi tiêu</FieldLabel>
        </UiField>
      )}
      {needsWallet && (eligibleWallets ? <>
        <Field label="Ví nhận tiền giải ngân" error={errors.disbursementWalletId?.message}>
          {(props) => <NativeSelect {...props} {...register("disbursementWalletId")} className="w-full">
            <NativeSelectOption value="">{eligibleWallets.length ? "Chọn ví nhận tiền" : "Không có ví phù hợp"}</NativeSelectOption>
            {eligibleWallets.map((wallet) => <NativeSelectOption key={wallet.id} value={wallet.id}>{wallet.name}</NativeSelectOption>)}
          </NativeSelect>}
        </Field>
        <p className="text-xs text-muted-foreground">Tiền mặt, tài khoản ngân hàng hoặc ví điện tử có thể nhận tiền giải ngân.</p>
      </> : <LoadMessage error={walletResult?.error} retry={refreshWallets} loadingText="Đang tải danh sách ví…" />)}
      <Field label="Ghi chú (tùy chọn)" error={errors.note?.message}>
        {(props) => <Input {...props} {...register("note")} />}
      </Field>
      <Controller control={control} name="bankName" render={({ field }) => <BankSelect value={field.value} onChange={field.onChange} />} />
      <Field label="Số tài khoản (tùy chọn)">{(props) => <Input {...props} {...register("bankAccount")} />}</Field>
      <Field label="Tên chủ tài khoản (tùy chọn)">{(props) => <Input {...props} {...register("bankAccountName")} />}</Field>
    </ActionDialog>
  );
}
