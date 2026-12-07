import { useId, useState } from "react";
import { CaretDownIcon } from "@phosphor-icons/react";
import { Input } from "@/components/ui/input";
import { Field } from "../shared";

const banks = [
  ["VCB", "Vietcombank"], ["ICB", "VietinBank"], ["BIDV", "BIDV"],
  ["VBA", "Agribank"], ["MB", "MBBank"], ["ACB", "ACB"], ["OCB", "OCB"],
  ["TCB", "Techcombank"], ["VPB", "VPBank"], ["TPB", "TPBank"], ["STB", "Sacombank"],
  ["HDB", "HDBank"], ["VIB", "VIB"], ["SHB", "SHB"], ["EIB", "Eximbank"], ["MSB", "MSB"],
] as const;
const custom = "__other__";

export default function BankSelect({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const [selection, setSelection] = useState(() => !value ? "" : banks.some(([code]) => code === value) ? value : custom);
  const [open, setOpen] = useState(false);
  const listId = useId();
  const selectedLabel = selection === custom ? "Ngân hàng khác (tự nhập)" : banks.find(([code]) => code === selection)?.[1] ?? "Chọn ngân hàng";
  const choose = (next: string) => {
    setSelection(next);
    onChange(next === custom ? "" : next);
    setOpen(false);
  };
  return (
    <div className="grid gap-2">
      <Field label="Ngân hàng nhận tiền (tùy chọn)">
        {(props) => <button {...props} type="button" aria-expanded={open} aria-controls={listId}
          className="flex h-9 w-full items-center justify-between rounded-md border border-input bg-transparent px-3 text-left text-sm shadow-xs outline-none focus-visible:ring-2 focus-visible:ring-ring"
          onClick={() => setOpen(!open)}>
          <span>{selectedLabel}</span><CaretDownIcon className="size-4 text-muted-foreground" aria-hidden="true" />
        </button>}
      </Field>
      {open && <div id={listId} role="group" aria-label="Danh sách ngân hàng" className="max-h-56 overflow-y-auto rounded-md border border-border bg-card p-1 shadow-sm">
        {[["", "Không chọn"], ...banks, [custom, "Ngân hàng khác (tự nhập)"]].map(([code, label]) => (
          <button key={code} type="button" onClick={() => choose(code)} aria-pressed={selection === code}
            className="block w-full rounded-sm px-3 py-2 text-left text-sm hover:bg-muted focus-visible:bg-muted focus-visible:outline-none aria-pressed:bg-accent aria-pressed:text-accent-foreground">
            {label}
          </button>
        ))}
      </div>}
      {selection === custom && <>
        <Field label="Tên hoặc mã ngân hàng">
          {(props) => <Input {...props} value={value} onChange={(event) => onChange(event.target.value)} placeholder="Ví dụ: TCB hoặc Techcombank" />}
        </Field>
        <p className="text-xs text-muted-foreground">Để tạo VietQR, nhập mã hoặc tên ngân hàng được VietQR hỗ trợ.</p>
      </>}
    </div>
  );
}
