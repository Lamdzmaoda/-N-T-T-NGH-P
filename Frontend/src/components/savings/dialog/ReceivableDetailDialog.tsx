import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { MoneyInput } from "@/components/ui/money-input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useReceivableStore } from "@/stores/useReceivableStore";
import { useWalletStore } from "@/stores/useWalletStore";
import { money, shortDate, useRequest } from "../helpers";
import { ActionDialog, Field, LoadMessage } from "../shared";

export default function ReceivableDetailDialog({ ownerId, id, close }: { ownerId: string; id: string; close: () => void }) {
  const [mode, setMode] = useState<"detail" | "edit" | "repay" | "remove">("detail");
  const [pending, setPending] = useState(false);
  const [amountValue, setAmountValue] = useState("");
  const store = useReceivableStore();
  const detail = store.detail?.ownerId === ownerId && store.detail.id === id ? store.detail : undefined;
  const loadDetail = store.loadDetail;
  useEffect(() => { void loadDetail(ownerId, id); }, [ownerId, id, loadDetail]);
  const loadWallets = useWalletStore(state => state.loadWalletOptions);
  const { result: walletsResult, refresh: refreshWallets } = useRequest(loadWallets, "Không thể tải danh sách ví.");
  const item = detail?.data?.receivable;
  if (!item) return <Dialog open onOpenChange={(open) => { if (!open) close(); }}><DialogContent className="savings-theme max-h-11/12 overflow-y-auto rounded-xl bg-card sm:max-w-lg"><DialogHeader><DialogTitle>Chi tiết khoản cho vay</DialogTitle><DialogDescription>Thông tin khoản cho vay và lịch sử thu hồi.</DialogDescription></DialogHeader><LoadMessage error={detail?.error} retry={() => void loadDetail(ownerId, id)} /></DialogContent></Dialog>;
  if (mode === "remove") return <ActionDialog title="Xóa khoản cho vay?" description="Khoản cho vay sẽ bị ẩn; các giao dịch đã ghi nhận không được hoàn tác." onClose={() => setMode("detail")} pending={pending} action="Xóa khoản cho vay" destructive onSubmit={async () => { setPending(true); try { await store.remove(ownerId, id); toast.success("Đã xóa khoản cho vay."); close(); } finally { setPending(false); } }}><p className="font-medium">{item.name}</p></ActionDialog>;
  if (mode === "edit") {
    async function submit(event: FormEvent<HTMLFormElement>) {
      const data = new FormData(event.currentTarget);
      const text = (key: string) => String(data.get(key) ?? "").trim();
      const name = text("name"), borrowerName = text("borrowerName");
      if (!name || !borrowerName) throw new Error("Nhập tên khoản cho vay và người vay.");
      setPending(true);
      try { await store.updateItem(ownerId, id, { name, borrowerName, dueDate: text("dueDate") || undefined, note: text("note") }); toast.success("Đã cập nhật khoản cho vay."); setMode("detail"); }
      finally { setPending(false); }
    }
    return <ActionDialog title="Chỉnh sửa khoản cho vay" description="Cập nhật thông tin người vay và hạn trả." onSubmit={submit} onClose={() => setMode("detail")} pending={pending} action="Lưu thay đổi">
      <Field label="Tên khoản cho vay">{(props) => <Input {...props} name="name" maxLength={120} defaultValue={item.name} />}</Field>
      <Field label="Người vay">{(props) => <Input {...props} name="borrowerName" maxLength={100} defaultValue={item.borrowerName} />}</Field>
      <Field label="Hạn trả">{(props) => <Input {...props} name="dueDate" type="date" defaultValue={item.dueDate ?? ""} />}</Field>
      {item.dueDate && <p className="text-xs text-muted-foreground">Hiện chỉ hỗ trợ thay đổi hạn trả; để trống sẽ giữ hạn hiện tại.</p>}
      <Field label="Ghi chú">{(props) => <Input {...props} name="note" defaultValue={item.note ?? ""} />}</Field>
    </ActionDialog>;
  }
  if (mode === "repay") {
    const wallets = walletsResult?.data?.filter((wallet) => wallet.type !== "CREDIT" && wallet.type !== "SAVING");
    async function submit(event: FormEvent<HTMLFormElement>) {
      const data = new FormData(event.currentTarget);
      const text = (key: string) => String(data.get(key) ?? "").trim();
      const raw = amountValue, amount = Number(raw), walletId = text("walletId");
      if (!/^\d+$/.test(raw) || !Number.isSafeInteger(amount) || amount <= 0 || amount > item!.remainingAmount) throw new Error("Nhập số tiền thu hồi lớn hơn 0 và không vượt số còn phải thu.");
      if (!wallets?.some((wallet) => wallet.id === walletId)) throw new Error("Chọn ví nhận tiền hợp lệ.");
      setPending(true);
      try { await store.repay(ownerId, id, { amount, walletId, receivedDate: text("receivedDate") ? text("receivedDate") + ":00" : undefined, note: text("note") || undefined }); toast.success("Đã ghi nhận thu hồi."); setAmountValue(""); setMode("detail"); }
      finally { setPending(false); }
    }
    return <ActionDialog title="Ghi nhận thu hồi" description={`Còn phải thu ${money(item.remainingAmount)}. Tiền sẽ được cộng vào ví nhận.`} onSubmit={submit} onClose={() => setMode("detail")} pending={pending} blocked={!wallets?.length} action="Ghi nhận">
      <Field label="Số tiền thu hồi (₫)">{(props) => <MoneyInput {...props} value={amountValue} onValueChange={setAmountValue} />}</Field>
      {wallets ? <Field label="Ví nhận tiền">{(props) => <NativeSelect {...props} name="walletId" className="w-full"><NativeSelectOption value="">{wallets.length ? "Chọn ví nhận tiền" : "Chưa có ví phù hợp"}</NativeSelectOption>{wallets.map((wallet) => <NativeSelectOption key={wallet.id} value={wallet.id}>{wallet.name} · {money(wallet.balance)}</NativeSelectOption>)}</NativeSelect>}</Field> : <LoadMessage error={walletsResult?.error} retry={refreshWallets} loadingText="Đang tải danh sách ví…" />}
      <Field label="Thời điểm nhận (tùy chọn)">{(props) => <Input {...props} name="receivedDate" type="datetime-local" />}</Field>
      <Field label="Ghi chú (tùy chọn)">{(props) => <Input {...props} name="note" />}</Field>
    </ActionDialog>;
  }
  return <Dialog open onOpenChange={(open) => { if (!open) close(); }}><DialogContent className="savings-theme max-h-11/12 overflow-y-auto rounded-xl bg-card sm:max-w-lg">
    <DialogHeader><DialogTitle>{item.name}</DialogTitle><DialogDescription>{item.borrowerName}</DialogDescription></DialogHeader>
    <dl className="grid grid-cols-2 gap-3 rounded-lg border border-border bg-muted p-4">
      <div><dt className="text-muted-foreground">Còn phải thu</dt><dd className="text-base font-bold">{money(item.remainingAmount)}</dd></div>
      <div><dt className="text-muted-foreground">Đã cho vay</dt><dd className="text-base font-semibold">{money(item.principalAmount)}</dd></div>
      <div><dt className="text-muted-foreground">Ngày cho vay</dt><dd className="text-base font-semibold">{item.lentDate ? shortDate(item.lentDate) : "Chưa ghi nhận"}</dd></div>
      <div><dt className="text-muted-foreground">Hạn trả</dt><dd className="text-base font-semibold">{item.dueDate ? shortDate(item.dueDate) : "Không thời hạn"}</dd></div>
      <div><dt className="text-muted-foreground">Trạng thái</dt><dd className="text-base font-semibold">{item.status === "PAID" ? "Đã thu đủ" : item.status === "OVERDUE" ? "Quá hạn" : "Đang theo dõi"}</dd></div>
    </dl>
    {item.note && <p className="break-words text-sm">{item.note}</p>}
    <div className="grid gap-2"><h3 className="text-sm font-bold">Lịch sử thu hồi</h3>{detail?.data?.repayments.length ? <ul className="max-h-56 divide-y divide-border overflow-auto rounded-lg border border-border">{detail.data.repayments.map((record) => <li key={record.id} className="grid gap-1 px-3 py-2"><div className="flex justify-between gap-2"><span>{shortDate(record.receivedDate)}</span><strong>{money(record.amountReceived)}</strong></div><span className="text-muted-foreground">{record.walletName}{record.note ? ` · ${record.note}` : ""}</span></li>)}</ul> : <p className="text-sm text-muted-foreground">Chưa có lần thu hồi nào.</p>}</div>
    <DialogFooter><Button variant="destructive" onClick={() => setMode("remove")}>Xóa</Button><Button variant="outline" onClick={() => setMode("edit")}>Chỉnh sửa</Button>{item.remainingAmount > 0 && <Button onClick={() => setMode("repay")}>Ghi nhận thu hồi</Button>}</DialogFooter>
  </DialogContent></Dialog>;
}
