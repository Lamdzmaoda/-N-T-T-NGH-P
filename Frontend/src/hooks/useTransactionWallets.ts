import { useCallback } from "react";
import { useRequest } from "@/components/savings/helpers";
import { useWalletStore } from "@/stores/useWalletStore";

export function useTransactionWallets(open: boolean) {
  const loadWallets = useWalletStore(state => state.loadTransactionWallets);
  const load = useCallback(async (signal: AbortSignal) => {
    if (open) return loadWallets(signal);
  }, [open, loadWallets]);

  return useRequest(load, "Không thể tải danh sách ví dùng cho giao dịch.");
}
