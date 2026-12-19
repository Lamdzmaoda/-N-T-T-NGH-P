import { useState } from "react";
import type { Wallet, WalletType } from "@/types/wallet";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Banknote, Landmark, Smartphone, CreditCard, PiggyBank, MoreHorizontal, Pencil, Trash2 } from "lucide-react";

const walletTypes: Record<WalletType, { label: string; icon: typeof Banknote }> = {
  BANK: { label: "Tài khoản ngân hàng", icon: Landmark },
  CASH: { label: "Ví tiền mặt", icon: Banknote },
  E_WALLET: { label: "Ví điện tử", icon: Smartphone },
  SAVING: { label: "Ví tiết kiệm", icon: PiggyBank },
  CREDIT: { label: "Ví tín dụng", icon: CreditCard },
};

interface WalletCardProps {
  wallet: Wallet;
  hiddenBalance: boolean;
  onEdit: (wallet: Wallet) => void;
  onDelete: (wallet: Wallet) => void;
  onToggleIncludeInTotal: (wallet: Wallet) => Promise<boolean>;
}

export function WalletCard({ wallet, hiddenBalance, onEdit, onDelete, onToggleIncludeInTotal }: WalletCardProps) {
  const config = walletTypes[wallet.type] ?? walletTypes.CASH;
  const [toggling, setToggling] = useState(false);
  const Icon = config.icon;
  const balance = new Intl.NumberFormat("vi-VN", { style: "currency", currency: wallet.currency || "VND" }).format(wallet.balance);
  return (
    <Card className="wallet-tile min-w-0 overflow-hidden rounded-xl border border-border bg-card py-0 shadow-xs">
      <CardContent className="flex h-full min-w-0 flex-col gap-2 p-3 md:gap-3 md:p-5">
        <div className="flex min-w-0 items-start gap-2">
          <div className="wallet-tile-icon flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground md:size-11" data-type={wallet.type}><Icon className="size-5" aria-hidden="true" /></div>
          <div className="min-w-0 flex-1">
            <h3><button type="button" onClick={() => onEdit(wallet)}
              className="max-w-full break-words rounded text-left text-sm font-semibold hover:text-primary focus-visible:outline-2 focus-visible:outline-ring"
              aria-label={`Chỉnh sửa ví ${wallet.name}`}>{wallet.name}</button></h3>
            <p className="mt-0.5 text-xs text-muted-foreground">{config.label}</p>
            <p className="mt-1 break-words text-lg font-semibold tabular-nums text-foreground md:text-xl">{hiddenBalance ? <span aria-label="Đã ẩn số dư">••••••</span> : balance}</p>
          </div>
          <DropdownMenu>
            <DropdownMenuTrigger render={<Button variant="ghost" size="icon" className="size-11 shrink-0 md:size-9" aria-label={`Thao tác với ví ${wallet.name}`} />}><MoreHorizontal className="size-5" /></DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem className="min-h-11 md:min-h-8" onClick={() => onEdit(wallet)}><Pencil className="size-4" /> Chỉnh sửa</DropdownMenuItem>
              <DropdownMenuItem className="min-h-11 md:min-h-8" variant="destructive" onClick={() => onDelete(wallet)}><Trash2 className="size-4" /> Xóa ví</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
        <label className="flex min-h-9 items-center justify-between gap-2 border-t border-border pt-1 text-xs text-muted-foreground">
          Tính vào tổng số dư
          <Switch checked={wallet.includeInTotal} disabled={toggling} onCheckedChange={async () => { if (toggling) return; setToggling(true); try { await onToggleIncludeInTotal(wallet); } finally { setToggling(false); } }} aria-label={`Tính ví ${wallet.name} vào tổng số dư`} />
        </label>
      </CardContent>
    </Card>
  );
}
