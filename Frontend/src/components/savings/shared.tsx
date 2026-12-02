import { useRef, useState, type FormEvent, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { MoneyInput } from "@/components/ui/money-input";
import { getErrorMessage } from "@/lib/errorHandler";
import { walletService } from "@/services/walletService";
import { toast } from "sonner";
import { money, selectClass, useRequest } from "./helpers";

export function LoadMessage({ error, retry, loadingText = "Đang tải dữ liệu…" }: {
  error?: string; retry: () => void; loadingText?: string;
}) {
  return error ? (
    <div className="space-y-2 rounded-xl border border-rose-200 bg-rose-50 p-4">
      <p role="alert" className="text-sm text-rose-800">{error}</p>
      <Button type="button" variant="outline" onClick={retry}>Thử lại</Button>
    </div>
  ) : <p role="status" className="p-4 text-sm text-slate-600">{loadingText}</p>;
}

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="grid gap-1.5 text-sm font-medium text-slate-800">
      {label}
      {children}
    </label>
  );
}

export function AmountField({ label, value, onChange }: {
  label: string; value: string; onChange: (value: string) => void;
}) {
  return <Field label={label}><MoneyInput value={value} onValueChange={onChange} /></Field>;
}

export function ActionDialog({ title, description, children, submit, success, onClose, onSaved,
  action = "Lưu", destructive = false, blocked = false }: {
  title: string;
  description: string;
  children: ReactNode;
  submit: (form: FormData) => Promise<void>;
  success: string;
  onClose: () => void;
  onSaved: () => void;
  action?: string;
  destructive?: boolean;
  blocked?: boolean;
}) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const submitting = useRef(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (blocked || submitting.current) return;
    const form = new FormData(event.currentTarget);
    submitting.current = true;
    setPending(true);
    setError("");
    try {
      await submit(form);
    } catch (error) {
      setError(getErrorMessage(error, "Không thể lưu thay đổi."));
      return;
    } finally {
      submitting.current = false;
      setPending(false);
    }
    toast.success(success);
    onSaved();
  }

  return (
    <Dialog open onOpenChange={(open) => { if (!open && !submitting.current) onClose(); }}>
      <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto rounded-2xl p-5 sm:max-w-lg sm:p-6" showCloseButton={!pending}>
        <DialogHeader>
          <DialogTitle className="text-lg font-bold">{title}</DialogTitle>
          <DialogDescription className="text-sm">{description}</DialogDescription>
        </DialogHeader>
        <form className="grid gap-4" onSubmit={handleSubmit}>
          <fieldset disabled={pending} className="grid min-w-0 gap-4">{children}</fieldset>
          {error && <p role="alert" className="text-sm text-rose-700">{error}</p>}
          <DialogFooter>
            <Button type="button" variant="outline" disabled={pending} onClick={onClose}>Hủy</Button>
            <Button type="submit" variant={destructive ? "destructive" : "default"} disabled={pending || blocked}>
              {pending ? "Đang lưu…" : action}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function WalletField({ label, name = "walletId", excludedId, excludedIds, required = true }: {
  label: string; name?: string; excludedId?: string; excludedIds?: ReadonlySet<string>; required?: boolean;
}) {
  const { result, refresh } = useRequest(walletService.getMyWallet, "Không thể tải danh sách ví.");
  if (!result || result.error) return <LoadMessage error={result?.error} retry={refresh} />;

  // GET /wallets chỉ trả ví hoạt động và không gửi trường isActive.
  const wallets = (result.data ?? []).filter(
    (wallet) => wallet.id !== excludedId && !excludedIds?.has(wallet.id),
  );
  return (
    <Field label={label}>
      <select className={selectClass} name={name} required={required} defaultValue="">
        <option value="">{wallets.length ? "Chọn ví" : "Chưa có ví khả dụng"}</option>
        {wallets.map((wallet) => (
          <option key={wallet.id} value={wallet.id}>{wallet.name} · {money(wallet.balance)}</option>
        ))}
      </select>
    </Field>
  );
}
