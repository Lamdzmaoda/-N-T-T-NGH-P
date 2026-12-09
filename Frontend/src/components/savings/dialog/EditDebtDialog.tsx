import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { MoneyInput } from "@/components/ui/money-input";
import type { Debt } from "@/services/debtService";
import { useDebtStore } from "@/stores/useDebtStore";
import { ActionDialog, Field } from "../shared";
import BankSelect from "./BankSelect";

export default function EditDebtDialog({ ownerId, debt, close }: { ownerId: string; debt: Debt; close: () => void }) {
  const update = useDebtStore((state) => state.updateDebt);
  const [pending, setPending] = useState(false);
  const [bankName, setBankName] = useState(debt.bankName ?? "");
  const [limitValue, setLimitValue] = useState(() => String(debt.principalAmount));
  async function submit(event: FormEvent<HTMLFormElement>) {
    const data = new FormData(event.currentTarget);
    const text = (key: string) => String(data.get(key) ?? "").trim();
    const name = text("name"), lenderName = text("lenderName"), rate = text("interestRate"), limit = limitValue;
    if (!name || !lenderName) throw new Error("Vui lòng nhập tên khoản nợ và bên cho vay.");
    if (!rate || !Number.isFinite(Number(rate)) || Number(rate) < 0 || Number(rate) > 500) throw new Error("Lãi suất phải từ 0 đến 500%.");
    if (debt.type === "CREDIT_LINE" && (!limit || !Number.isFinite(Number(limit)) || Number(limit) <= 0 || Number(limit) < debt.remainingAmount)) throw new Error("Hạn mức phải lớn hơn 0 và không thấp hơn dư nợ.");
    setPending(true);
    try {
      await update(ownerId, debt.id, { name, lenderName, interestRate: Number(rate), principalAmount: debt.type === "CREDIT_LINE" ? Number(limit) : undefined, dueDate: text("dueDate") || undefined, note: text("note"), bankName: bankName.trim(), bankAccount: text("bankAccount"), bankAccountName: text("bankAccountName") });
      toast.success("Đã cập nhật khoản nợ.");
      close();
    } finally { setPending(false); }
  }
  return (
    <ActionDialog title="Chỉnh sửa khoản nợ" description="Cập nhật thông tin khoản vay và tài khoản thanh toán." onSubmit={submit} onClose={close} pending={pending} action="Lưu thay đổi">
      <Field label="Tên khoản nợ">{(props) => <Input {...props} name="name" defaultValue={debt.name} maxLength={120} />}</Field>
      <Field label="Bên cho vay">{(props) => <Input {...props} name="lenderName" defaultValue={debt.lenderName} maxLength={100} />}</Field>
      {debt.type === "CREDIT_LINE" && <Field label="Hạn mức tín dụng (₫)">{(props) => <MoneyInput {...props} value={limitValue} onValueChange={setLimitValue} />}</Field>}
      <Field label="Lãi suất (%/năm)">{(props) => <Input {...props} name="interestRate" type="number" min="0" max="500" step="any" defaultValue={debt.interestRate} />}</Field>
      <Field label="Hạn trả">{(props) => <Input {...props} name="dueDate" type="date" defaultValue={debt.dueDate ?? ""} />}</Field>
      <BankSelect value={bankName} onChange={setBankName} />
      <Field label="Số tài khoản">{(props) => <Input {...props} name="bankAccount" defaultValue={debt.bankAccount ?? ""} />}</Field>
      <Field label="Tên chủ tài khoản">{(props) => <Input {...props} name="bankAccountName" defaultValue={debt.bankAccountName ?? ""} />}</Field>
      <Field label="Ghi chú">{(props) => <Input {...props} name="note" defaultValue={debt.note ?? ""} />}</Field>
    </ActionDialog>
  );
}
