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
  onEdit: (wallet: Wallet) => void;
  onDelete: (wallet: Wallet) => void;
  onToggleIncludeInTotal: (wallet: Wallet) => Promise<boolean>;
}

export function WalletCard({ wallet, onEdit, onDelete, onToggleIncludeInTotal }: WalletCardProps) {
  const config = walletTypes[wallet.type] ?? walletTypes.CASH;
  const [toggling, setToggling] = useState(false);
  const Icon = config.icon;
  const balance = new Intl.NumberFormat("vi-VN", { style: "currency", currency: wallet.currency || "VND" }).format(wallet.balance);
  return (
    <Card className="wallet-tile overflow-hidden rounded-xl border border-border bg-card shadow-xs">
      <CardContent className="flex h-full flex-col gap-5 p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="wallet-tile-icon flex size-11 items-center justify-center rounded-xl bg-primary text-primary-foreground" data-type={wallet.type}><Icon className="size-5" aria-hidden="true" /></div>
          <DropdownMenu>
            <DropdownMenuTrigger render={<Button variant="ghost" size="icon-sm" aria-label={`Thao tác với ví ${wallet.name}`} />}><MoreHorizontal className="size-5" /></DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => onEdit(wallet)}><Pencil className="size-4" /> Chỉnh sửa</DropdownMenuItem>
              <DropdownMenuItem onClick={() => onDelete(wallet)}><Trash2 className="size-4" /> Xóa ví</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
        <div className="min-w-0 flex-1"><p className="text-xs text-muted-foreground">{config.label}</p><h3 className="mt-1 break-words text-sm font-medium text-foreground">{wallet.name}</h3><p className="mt-3 break-words text-xl font-semibold tabular-nums text-foreground">{balance}</p></div>
        <div className="flex items-center justify-between gap-3 border-t border-border pt-4"><span className="text-xs text-muted-foreground">{wallet.currency || "VND"}</span><div className="flex items-center gap-2"><span className="text-xs text-muted-foreground">Tính vào tổng</span><Switch checked={wallet.includeInTotal} disabled={toggling} onCheckedChange={async () => { if (toggling) return; setToggling(true); try { await onToggleIncludeInTotal(wallet); } finally { setToggling(false); } }} aria-label={`Tính ví ${wallet.name} vào tổng tài sản`} /></div></div>
      </CardContent>
    </Card>
  );
}
