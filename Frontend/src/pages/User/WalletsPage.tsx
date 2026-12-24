import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router";
import { Highlight, HighlightItem } from "@animate-ui/react/primitives/effects/highlight";
import { CountingNumber } from "@animate-ui/react/primitives/texts/counting-number";
import { Eye, EyeOff, Plus, Search, Wallet as WalletIcon } from "lucide-react";
import { AppSidebar } from "@/components/app-sidebar";
import DashboardHeader from "@/components/layout/DashboardHeader";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Skeleton } from "@/components/ui/skeleton";
import { WalletCard } from "@/components/wallet/content/WalletCard";
import { WalletCreateDialog } from "@/components/wallet/dialog/WalletCreateDialog";
import { WalletEditDialog } from "@/components/wallet/dialog/WalletEditDialog";
import { WalletDeleteDialog } from "@/components/wallet/dialog/WalletDeleteDialog";
import { useRequest } from "@/components/savings/helpers";
import { useWalletStore } from "@/stores/useWalletStore";
import type { Wallet, WalletType } from "@/types/wallet";
import { cn } from "@/lib/utils";
import "@/styles/budget/budget-theme.css";
import "@/styles/wallet/wallet-page.css";

type FilterTab = "ALL" | WalletType;
const tabs: { id: FilterTab; label: string }[] = [
  { id: "ALL", label: "Tất cả" }, { id: "BANK", label: "Ngân hàng" },
  { id: "E_WALLET", label: "Ví điện tử" }, { id: "CASH", label: "Tiền mặt" },
  { id: "CREDIT", label: "Tín dụng" }, { id: "SAVING", label: "Tiết kiệm" },
];

const visibilityKey = "moniq:wallet-balances-hidden";

function readHiddenBalances() {
  try {
    return sessionStorage.getItem(visibilityKey) === "1";
  } catch {
    return false;
  }
}

export default function WalletsPage() {
  const { wallets, walletsLoaded, linkedWalletIds, totalBalance, loading, loadLinkedWalletIds, fetchMyWallets, fetchTotalBalance, toggleIncludeInTotal } = useWalletStore();
  const [activeTab, setActiveTab] = useState<FilterTab>("ALL");
  const [hidden, setHidden] = useState(readHiddenBalances);
  function toggleBalances() {
    setHidden(!hidden);
    try {
      sessionStorage.setItem(visibilityKey, hidden ? "0" : "1");
    } catch {
      // The toggle still works when browser storage is disabled.
    }
  }
  const [search, setSearch] = useState("");
  const [createOpen, setCreateOpen] = useState(false);
  const [editingWallet, setEditingWallet] = useState<Wallet | null>(null);
  const [deletingWallet, setDeletingWallet] = useState<Wallet | null>(null);
  const { result: goalsResult, refresh: refreshGoals } = useRequest(loadLinkedWalletIds, "Không thể tải thông tin ví liên kết với mục tiêu tiết kiệm.");

  useEffect(() => { void fetchMyWallets(); void fetchTotalBalance(); }, [fetchMyWallets, fetchTotalBalance]);
  const managedWallets = useMemo(() => {
    const linkedIds = linkedWalletIds;
    if (!linkedIds) return [];
    return wallets.filter((wallet) => !linkedIds.has(wallet.id));
  }, [linkedWalletIds, wallets]);
  const ready = walletsLoaded && linkedWalletIds !== undefined;
  const hasLinkedWallets = ready && managedWallets.length < wallets.length;
  const keyword = search.trim().toLocaleLowerCase("vi");
  const filteredWallets = managedWallets.filter((wallet) => (activeTab === "ALL" || wallet.type === activeTab) && wallet.name.toLocaleLowerCase("vi").includes(keyword));
  const currency = totalBalance?.currency || "VND";
  const formatter = useMemo(() => new Intl.NumberFormat("vi-VN", { style: "currency", currency }), [currency]);

  return <SidebarProvider><AppSidebar /><SidebarInset className="savings-theme flex h-dvh min-w-0 flex-col overflow-hidden bg-background"><DashboardHeader />
    <main className="min-h-0 min-w-0 flex-1 overflow-y-auto p-3 md:p-6 lg:p-8"><div className="dash-enter mx-auto flex min-w-0 max-w-7xl flex-col gap-3 md:gap-6">
      <header className="flex items-center justify-between gap-2">
        <div className="min-w-0"><h1 className="text-xl font-bold tracking-tight text-foreground md:text-2xl">Ví của tôi</h1><p className="mt-1 hidden text-sm text-muted-foreground md:block">Quản lý tài khoản ngân hàng, ví điện tử và tiền mặt.</p></div>
        <Button data-tour="wallet-add" className="h-10 shrink-0 gap-1.5 rounded-lg px-3.5 font-semibold" onClick={() => setCreateOpen(true)}><Plus data-icon="inline-start" /> Thêm ví</Button>
      </header>
      <section data-tour="wallet-total" className="wallet-summary relative min-w-0 overflow-hidden rounded-xl border border-primary bg-primary p-3 text-primary-foreground dark:border-border dark:bg-card dark:text-foreground md:p-6" aria-label="Tổng số dư ví">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="flex items-center gap-1">
            <p className="text-sm font-medium dark:text-muted-foreground">Tổng số dư ví</p>
            <Button type="button" size="icon" variant="ghost" className="size-6 rounded-md hover:bg-primary-foreground/15 hover:text-primary-foreground focus-visible:ring-primary-foreground dark:hover:bg-muted dark:hover:text-foreground dark:focus-visible:ring-ring"
              onClick={toggleBalances} aria-label="Ẩn số dư các ví" aria-pressed={hidden}
              title={hidden ? "Hiện số dư các ví" : "Ẩn số dư các ví"}>
              {hidden ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}
            </Button>
          </div>
          {ready && <span className="rounded-md bg-black/10 px-2 py-1 text-xs font-medium dark:bg-muted dark:text-muted-foreground">{managedWallets.length} ví trong danh sách</span>}
        </div>
        {loading && !totalBalance ? <Skeleton className="mt-2 h-8 w-40 max-w-full" /> : <p className="mt-1 break-words text-2xl font-bold tabular-nums md:text-3xl">
          {hidden ? <span aria-label="Đã ẩn số dư">••••••</span> : !totalBalance ? "—" : (
            <span key={currency}>
              <CountingNumber
                number={totalBalance.totalBalance}
                initiallyStable
                decimalPlaces={formatter.resolvedOptions().maximumFractionDigits}
                decimalSeparator=","
                thousandSeparator="."
              />
              {"\u00a0"}{formatter.formatToParts(0).find(part => part.type === "currency")?.value}
            </span>
          )}
        </p>}
        <p className="mt-1 text-xs dark:text-muted-foreground">Gồm số dư các ví bật “Tính vào tổng”.</p>
        {hasLinkedWallets && <Link to="/savings" className="mt-1 inline-flex min-h-9 items-center text-xs font-medium text-primary-foreground underline underline-offset-4 dark:text-primary">Xem ví liên kết mục tiêu tiết kiệm</Link>}
      </section>
      <div data-tour="wallet-toolbar" className="wallet-toolbar grid min-w-0 grid-cols-5 items-center gap-2 md:flex md:flex-wrap md:justify-between md:gap-3">
        <div className="col-span-2 min-w-0 md:hidden">
          <NativeSelect aria-label="Loại ví" value={activeTab}
            className="w-full min-w-0 *:data-[slot=native-select]:h-11"
            onChange={event => { const tab = tabs.find(item => item.id === event.target.value); if (tab) setActiveTab(tab.id); }}>
            {tabs.map(tab => <NativeSelectOption key={tab.id} value={tab.id}>{tab.label}</NativeSelectOption>)}
          </NativeSelect>
        </div>
        <div role="group" aria-label="Lọc ví theo loại" className="hidden flex-wrap items-center gap-1 rounded-xl bg-muted p-1 md:flex">
          <Highlight value={activeTab} controlledItems click={false} className="wallet-filter-active inset-0 rounded-lg">
            {tabs.map((tab) => {
              const active = activeTab === tab.id;
              return (
                <HighlightItem key={tab.id} value={tab.id}>
                  <Button type="button" size="sm" variant="ghost" aria-pressed={active}
                    onClick={() => setActiveTab(tab.id)}
                    className={cn("rounded-lg transition-colors", active && "text-primary hover:bg-transparent hover:text-primary")}>
                    {tab.label}
                    {tab.id === "ALL" && ready && <span className="wallet-filter-count">{managedWallets.length}</span>}
                  </Button>
                </HighlightItem>
              );
            })}
          </Highlight>
        </div><div className="wallet-search relative col-span-3 min-w-0"><Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" /><Input aria-label="Tìm kiếm ví" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Tìm ví…" className="h-11 rounded-lg bg-card pl-9 md:h-9" /></div></div>
      {goalsResult?.error ? <div className="rounded-xl border border-border bg-card p-5"><p role="alert" className="text-sm text-destructive">{goalsResult.error}</p><Button className="mt-3" type="button" variant="outline" onClick={refreshGoals}>Thử lại</Button></div> : !ready ? <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">{[1, 2, 3].map((item) => <Skeleton key={item} className="h-52 rounded-xl" />)}</div> : filteredWallets.length === 0 ? <div className="flex flex-col items-center rounded-xl border border-dashed border-border bg-card p-10 text-center"><WalletIcon className="size-8 text-muted-foreground" aria-hidden="true" /><h2 className="mt-3 font-semibold">{search || activeTab !== "ALL" ? "Không tìm thấy ví phù hợp" : "Chưa có ví nào"}</h2><p className="mt-1 text-sm text-muted-foreground">{search || activeTab !== "ALL" ? "Thử tìm bằng tên khác hoặc chọn loại ví khác." : "Thêm ví đầu tiên để bắt đầu quản lý tài chính."}</p>{!search && activeTab === "ALL" && <Button className="mt-4" onClick={() => setCreateOpen(true)}><Plus data-icon="inline-start" /> Thêm ví mới</Button>}</div> : <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">{filteredWallets.map((wallet) => <WalletCard key={wallet.id} hiddenBalance={hidden} wallet={wallet} onEdit={setEditingWallet} onDelete={setDeletingWallet} onToggleIncludeInTotal={toggleIncludeInTotal} />)}</div>}
    </div></main></SidebarInset>
    <WalletCreateDialog open={createOpen} onOpenChange={setCreateOpen} />
    <WalletEditDialog wallet={editingWallet} open={!!editingWallet} onOpenChange={(open) => { if (!open) setEditingWallet(null); }} />
    <WalletDeleteDialog wallet={deletingWallet} open={!!deletingWallet} onOpenChange={(open) => { if (!open) setDeletingWallet(null); }} />
  </SidebarProvider>;
}
