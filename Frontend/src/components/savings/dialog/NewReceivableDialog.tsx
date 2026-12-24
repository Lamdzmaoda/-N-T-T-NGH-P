import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { MoneyInput } from "@/components/ui/money-input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { useWalletStore } from "@/stores/useWalletStore";
import { useReceivableStore } from "@/stores/useReceivableStore";
import { localToday } from "@/lib/localToday";
import { money, useRequest } from "../helpers";
import { ActionDialog, Field, LoadMessage } from "../shared";

export default function NewReceivableDialog({ ownerId, close }: { ownerId: string; close: () => void }) {
  const createItem = useReceivableStore((state) => state.createItem);
  const loadWallets = useWalletStore(state => state.loadWalletOptions);
  const { result, refresh } = useRequest(loadWallets, "Không thể tải danh sách ví.");
  const [pending, setPending] = useState(false);
  const [amountValue, setAmountValue] = useState("");
  const wallets = result?.data?.filter((wallet) => wallet.type !== "CREDIT" && wallet.type !== "SAVING");
  async function submit(event: FormEvent<HTMLFormElement>) {
    const data = new FormData(event.currentTarget);
    const text = (key: string) => String(data.get(key) ?? "").trim();
    const name = text("name"), borrowerName = text("borrowerName"), sourceWalletId = text("sourceWalletId"), raw = amountValue, amount = Number(raw);
    if (!name || !borrowerName) throw new Error("Nhập tên khoản cho vay và người vay.");
    if (!/^\d+$/.test(raw) || !Number.isSafeInteger(amount) || amount <= 0) throw new Error("Nhập số tiền nguyên lớn hơn 0.");
    const wallet = wallets?.find((item) => item.id === sourceWalletId);
    if (!wallet) throw new Error("Chọn ví nguồn hợp lệ.");
    if (wallet.balance < amount) throw new Error("Số dư ví nguồn không đủ để cho vay.");
    const lentDate = text("lentDate") || undefined;
    const dueDate = text("dueDate") || undefined;
    if (lentDate && dueDate && dueDate < lentDate) throw new Error("Hạn trả không được trước ngày cho vay.");
    setPending(true);
    try {
      await createItem(ownerId, { name, borrowerName, principalAmount: amount, sourceWalletId, lentDate, dueDate, note: text("note") || undefined });
      toast.success("Đã tạo khoản cho vay."); close();
    } finally { setPending(false); }
  }
  return <ActionDialog title="Thêm khoản cho vay" description="Số tiền cho vay sẽ được trừ khỏi ví nguồn đã chọn." onSubmit={submit} onClose={close} pending={pending} blocked={!wallets?.length} action="Thêm khoản cho vay">
    <Field label="Tên khoản cho vay">{(props) => <Input {...props} name="name" maxLength={120} placeholder="Ví dụ: Cho bạn An vay" />}</Field>
    <Field label="Người vay">{(props) => <Input {...props} name="borrowerName" maxLength={100} />}</Field>
    <Field label="Số tiền cho vay (₫)">{(props) => <MoneyInput {...props} value={amountValue} onValueChange={setAmountValue} />}</Field>
    {wallets ? <Field label="Ví nguồn">{(props) => <NativeSelect {...props} name="sourceWalletId" className="w-full"><NativeSelectOption value="">{wallets.length ? "Chọn ví nguồn" : "Chưa có ví phù hợp"}</NativeSelectOption>{wallets.map((wallet) => <NativeSelectOption key={wallet.id} value={wallet.id}>{wallet.name} · {money(wallet.balance)}</NativeSelectOption>)}</NativeSelect>}</Field> : <LoadMessage error={result?.error} retry={refresh} loadingText="Đang tải danh sách ví…" />}
    <Field label="Ngày cho vay">{(props) => <Input {...props} name="lentDate" type="date" defaultValue={localToday()} />}</Field>
    <Field label="Hạn trả (tùy chọn)">{(props) => <Input {...props} name="dueDate" type="date" />}</Field>
    <Field label="Ghi chú (tùy chọn)">{(props) => <Input {...props} name="note" />}</Field>
  </ActionDialog>;
}
