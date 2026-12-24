import { useId } from "react";
import { Banknote, Check, CreditCard, Landmark, PiggyBank, Smartphone } from "lucide-react";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import type { WalletType } from "@/types/wallet";

const walletTypeOptions = [
  { type: "CASH", label: "Tiền mặt", description: "Tiền trong túi, ví cá nhân", icon: Banknote },
  { type: "BANK", label: "Tài khoản ngân hàng", description: "Vietcombank, MB, Techcombank...", icon: Landmark },
  { type: "E_WALLET", label: "Ví điện tử", description: "MoMo, ZaloPay, Viettel Money...", icon: Smartphone },
  { type: "SAVING", label: "Sổ tiết kiệm", description: "Quỹ tích lũy định kỳ", icon: PiggyBank },
  { type: "CREDIT", label: "Thẻ tín dụng", description: "Thẻ chi tiêu trước trả sau", icon: CreditCard },
] satisfies { type: WalletType; label: string; description: string; icon: typeof Banknote }[];

export function WalletTypePicker({ value, onChange, error }: {
  value: WalletType;
  onChange: (value: WalletType) => void;
  error?: string;
}) {
  const errorId = useId();

  return (
    <fieldset data-tour="wallet-field-type" className="min-w-0 space-y-2" aria-describedby={error ? errorId : undefined}>
      <legend className="mb-2 text-xs font-semibold text-foreground">
        Loại ví <span className="text-destructive">*</span>
      </legend>
      <div className="grid grid-cols-2 gap-2">
        {walletTypeOptions.map(({ type, label, description, icon: Icon }) => {
          const selected = value === type;
          return (
            <button
              key={type}
              type="button"
              aria-pressed={selected}
              onClick={() => onChange(type)}
              className={cn(
                "flex min-w-0 items-start gap-2 rounded-xl border p-2.5 text-left transition-colors focus-visible:outline-2 focus-visible:outline-ring sm:p-3",
                selected ? "border-primary bg-primary/10" : "border-border bg-muted/40 hover:bg-muted",
              )}
            >
              <span className={cn(
                "grid size-8 shrink-0 place-items-center rounded-lg",
                selected ? "bg-primary text-primary-foreground" : "bg-muted text-foreground",
              )}>
                <Icon aria-hidden="true" className="size-4" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex items-start justify-between gap-1 text-xs font-semibold leading-snug text-foreground">
                  <span>{label}</span>
                  {selected && <Check aria-hidden="true" className="size-3.5 shrink-0 text-primary" />}
                </span>
                <span className="mt-0.5 block text-xs leading-snug text-muted-foreground">{description}</span>
              </span>
            </button>
          );
        })}
      </div>
      {error && <p id={errorId} className="text-xs text-destructive">{error}</p>}
    </fieldset>
  );
}

export function WalletIncludeInTotalField({ checked, onChange }: {
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  const id = useId();
  const descriptionId = useId();

  return (
    <div data-tour="wallet-field-include" className="flex items-center justify-between gap-3 rounded-xl border border-border bg-muted/50 p-3">
      <div className="space-y-1">
        <Label htmlFor={id} className="cursor-pointer font-semibold text-foreground">Tính vào tổng tài sản</Label>
        <p id={descriptionId} className="text-xs text-muted-foreground">
          Bao gồm số dư ví này trong tổng tài sản ở trang Tổng quan.
        </p>
      </div>
      <Switch id={id} aria-describedby={descriptionId} checked={checked} onCheckedChange={onChange} />
    </div>
  );
}
