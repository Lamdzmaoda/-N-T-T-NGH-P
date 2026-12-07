import { useCallback } from "react";
import { useRequest } from "@/components/savings/helpers";
import { savingsService } from "@/services/savingsService";
import { walletService } from "@/services/walletService";

export function useTransactionWallets(open: boolean) {
  const load = useCallback(async (signal: AbortSignal) => {
    if (!open) return undefined;
    const [wallets, goals] = await Promise.all([
      walletService.getMyWallet(),
      savingsService.getSavings(signal),
    ]);
    const linkedWalletIds = new Set(goals.map((goal) => goal.walletId));
    return wallets.filter((wallet) => !linkedWalletIds.has(wallet.id));
  }, [open]);

  return useRequest(load, "Không thể tải danh sách ví dùng cho giao dịch.");
}
