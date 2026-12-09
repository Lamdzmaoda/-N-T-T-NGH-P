import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Highlight, HighlightItem } from "@animate-ui/react/primitives/effects/highlight";
import { Progress } from "@animate-ui/react/primitives/base-ui/progress";
import { ClockIcon, PlusIcon, ReceiptIcon, WarningCircleIcon, MagnifyingGlassIcon } from "@phosphor-icons/react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Empty, EmptyHeader, EmptyTitle } from "@/components/ui/empty";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAuthStore } from "@/stores/useAuthStore";
import { useDebtStore } from "@/stores/useDebtStore";
import { useReceivableStore } from "@/stores/useReceivableStore";
import { cn } from "@/lib/utils";
import { money, shortDate } from "./helpers";
import { LoadMessage } from "./shared";
import DebtDetailDialog from "./dialog/DebtDetailDialog";
import NewDebtDialog from "./dialog/NewDebtDialog";
import NewReceivableDialog from "./dialog/NewReceivableDialog";
import ReceivableDetailDialog from "./dialog/ReceivableDetailDialog";
import "./debt-ledger.css";

const statusLabel = { ACTIVE: "Đang trả", PAID: "Đã tất toán", OVERDUE: "Quá hạn" };
const statusVariant = { ACTIVE: "outline", PAID: "secondary", OVERDUE: "destructive" } as const;
const PAGE_SIZE = 6;
type DebtGroup = "FRIENDS" | "BANK" | "CREDIT" | "OTHER";
const groupLabels: Record<DebtGroup, string> = {
  FRIENDS: "Bạn bè",
  BANK: "Ngân hàng",
  CREDIT: "Tín dụng",
  OTHER: "Khác",
};

export default function DebtLedger() {
  const ownerId = useAuthStore((state) => state.user?.id);
  return <AccountDebtLedger key={ownerId} ownerId={ownerId} />;
}

function AccountDebtLedger({ ownerId }: { ownerId?: string }) {
  const [adding, setAdding] = useState(false);
  const [addingReceivable, setAddingReceivable] = useState(false);
  const [selectedId, setSelectedId] = useState<string>();
  const [selectedReceivableId, setSelectedReceivableId] = useState<string>();
  const [receivableSearch, setReceivableSearch] = useState("");
  const [receivableStatus, setReceivableStatus] = useState("ALL");
  const [receivablePage, setReceivablePage] = useState(1);
  const [activeTab, setActiveTab] = useState("payable");
  const [completedFilter, setCompletedFilter] = useState<"all" | "debt" | "receivable">("all");
  const [completedSearch, setCompletedSearch] = useState("");
  const [completedPage, setCompletedPage] = useState(1);
  const [page, setPage] = useState(1);
  const [typeFilter, setTypeFilter] = useState<"ALL" | DebtGroup>("ALL");
  const [search, setSearch] = useState("");
  const [groups, setGroups] = useState<Record<string, DebtGroup>>(() => {
    if (!ownerId) return {};
    try {
      const value: unknown = JSON.parse(localStorage.getItem("debt-groups:" + ownerId) || "{}");
      if (!value || typeof value !== "object" || Array.isArray(value)) return {};
      return Object.fromEntries(Object.entries(value).filter(([, group]) =>
        typeof group === "string" && Object.hasOwn(groupLabels, group)
      )) as Record<string, DebtGroup>;
    } catch {
      return {};
    }
  });
  const loadDebts = useDebtStore((state) => state.loadDebts);
  const loadReceivables = useReceivableStore((state) => state.load);
  const receivables = useReceivableStore((state) => state.ownerId === ownerId ? state.items : undefined);
  const receivableError = useReceivableStore((state) => state.ownerId === ownerId ? state.error : undefined);
  const debts = useDebtStore((state) => state.ownerId === ownerId ? state.debts : undefined);
  const loadError = useDebtStore((state) => state.ownerId === ownerId ? state.error : undefined);

  useEffect(() => {
    if (ownerId) void loadDebts(ownerId);
  }, [ownerId, loadDebts]);
  useEffect(() => {
    if (ownerId && (activeTab === "receivable" || activeTab === "paid")) void loadReceivables(ownerId);
  }, [ownerId, activeTab, loadReceivables]);

  const refresh = () => { if (ownerId) void loadDebts(ownerId); };
  const changeGroup = (id: string, group: DebtGroup) => {
    const updated = { ...groups, [id]: group };
    try {
      localStorage.setItem("debt-groups:" + ownerId, JSON.stringify(updated));
      setGroups(updated);
    } catch {
      toast.error("Không thể lưu nhóm khoản nợ trên thiết bị này.");
    }
  };
  const unpaidDebts = debts?.filter((debt) => debt.status !== "PAID");
  const paidDebts = debts?.filter((debt) => debt.status === "PAID");
  const overdueCount = debts?.filter((debt) => debt.status === "OVERDUE").length;
  const remaining = debts?.reduce((sum, debt) => sum + debt.remainingAmount, 0);
  const tabDebts = activeTab === "paid" ? paidDebts : unpaidDebts;
  const keyword = search.trim().toLocaleLowerCase("vi");
  const filteredDebts = tabDebts?.filter((debt) =>
    (typeFilter === "ALL" || (groups[debt.id] ?? (debt.type === "CREDIT_LINE" ? "CREDIT" : "OTHER")) === typeFilter)
    && (debt.name.toLocaleLowerCase("vi").includes(keyword) || debt.lenderName.toLocaleLowerCase("vi").includes(keyword))
  );
  const pageCount = Math.max(1, Math.ceil((filteredDebts?.length ?? 0) / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount);
  const visibleDebts = filteredDebts?.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);
  const receivableKeyword = receivableSearch.trim().toLocaleLowerCase("vi");
  const filteredReceivables = receivables?.filter((item) =>
    (receivableStatus === "ALL" ? item.status !== "PAID" : item.status === receivableStatus)
    && (item.name.toLocaleLowerCase("vi").includes(receivableKeyword) || item.borrowerName.toLocaleLowerCase("vi").includes(receivableKeyword))
  );
  const receivablePageCount = Math.max(1, Math.ceil((filteredReceivables?.length ?? 0) / PAGE_SIZE));
  const currentReceivablePage = Math.min(receivablePage, receivablePageCount);
  const visibleReceivables = filteredReceivables?.slice((currentReceivablePage - 1) * PAGE_SIZE, currentReceivablePage * PAGE_SIZE);
  const receivableTotal = receivables?.reduce((sum, item) => sum + item.remainingAmount, 0);
  const completedKeyword = completedSearch.trim().toLocaleLowerCase("vi");
  const completedItems = [
    ...(completedFilter !== "receivable" ? (paidDebts ?? []).map((item) => ({ kind: "debt" as const, id: item.id, name: item.name, person: item.lenderName, amount: item.principalAmount })) : []),
    ...(completedFilter !== "debt" ? (receivables ?? []).filter((item) => item.status === "PAID").map((item) => ({ kind: "receivable" as const, id: item.id, name: item.name, person: item.borrowerName, amount: item.principalAmount })) : []),
  ].filter((item) => item.name.toLocaleLowerCase("vi").includes(completedKeyword) || item.person.toLocaleLowerCase("vi").includes(completedKeyword));
  const completedPageCount = Math.max(1, Math.ceil(completedItems.length / PAGE_SIZE));
  const currentCompletedPage = Math.min(completedPage, completedPageCount);
  const visibleCompleted = completedItems.slice((currentCompletedPage - 1) * PAGE_SIZE, currentCompletedPage * PAGE_SIZE);

  return (
    <section className="grid gap-4" aria-label="Quản lý khoản nợ">
      <Tabs value={activeTab} onValueChange={(value) => { setActiveTab(value); setPage(1); }} className="gap-4">
      <header className="flex flex-wrap items-center gap-4 lg:flex-nowrap">
        <div className="grid w-full gap-5 lg:w-1/3 lg:shrink-0">
          <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">Sổ nợ</h1>
          <p className="mt-1 text-sm text-muted-foreground">Theo dõi các khoản phải trả.</p>
          </div>
          <TabsList aria-label="Loại khoản nợ" className="h-auto w-full flex-wrap justify-start gap-1 rounded-xl border border-border bg-card p-1 group-data-horizontal/tabs:h-auto sm:w-fit">
            <TabsTrigger value="payable" className="h-8 flex-none rounded-lg px-3 data-active:bg-blue-50 data-active:text-blue-700">Bạn cần trả</TabsTrigger>
            <TabsTrigger value="receivable" className="h-8 flex-none rounded-lg px-3 data-active:bg-blue-50 data-active:text-blue-700">Người khác cần trả</TabsTrigger>
            <TabsTrigger value="paid" className="h-8 flex-none rounded-lg px-3 data-active:bg-blue-50 data-active:text-blue-700">Đã hoàn tất</TabsTrigger>
          </TabsList>
        </div>
          {activeTab !== "paid" && <dl className="grid min-h-36 w-full min-w-0 grid-cols-2 items-center gap-x-6 gap-y-4 rounded-xl bg-muted/60 px-6 py-6 sm:grid-cols-3 lg:w-auto lg:flex-1">
            <div className="col-span-2 min-w-0 sm:col-span-1">
              <dt className="text-sm font-medium text-muted-foreground">{activeTab === "receivable" ? "Tổng còn phải thu" : "Tổng dư nợ"}</dt>
              <dd className="mt-2 break-words text-2xl font-bold text-foreground tabular-nums">{activeTab === "receivable" ? (receivableTotal === undefined ? (receivableError ? "Chưa tải được" : "Đang tải…") : money(receivableTotal)) : remaining === undefined ? (loadError ? "Chưa tải được" : "Đang tải…") : money(remaining)}</dd>
            </div>
            <div>
              <dt className="flex items-center gap-1 text-sm text-muted-foreground"><ClockIcon className="size-4 text-primary" aria-hidden="true" /> {activeTab === "receivable" ? "Còn phải thu" : "Đang trả"}</dt>
              <dd className="mt-2 text-2xl font-bold text-foreground tabular-nums">{activeTab === "receivable" ? receivables?.filter((item) => item.status !== "PAID").length ?? "—" : unpaidDebts?.filter((debt) => debt.status === "ACTIVE").length ?? "—"}</dd>
            </div>
            <div>
              <dt className="flex items-center gap-1 text-sm text-muted-foreground"><WarningCircleIcon className="size-4 text-destructive" aria-hidden="true" /> Quá hạn</dt>
              <dd className="mt-2 text-2xl font-bold text-foreground tabular-nums">{activeTab === "receivable" ? receivables?.filter((item) => item.status === "OVERDUE").length ?? "—" : overdueCount ?? "—"}</dd>
            </div>
          </dl>}
          <div className="ml-auto flex justify-end lg:ml-0 lg:w-36 lg:shrink-0 lg:self-end lg:pb-3">
          {activeTab === "payable" && (
            <Button type="button" size="lg" className="shrink-0 rounded-xl shadow-sm shadow-primary/20 sm:ml-auto lg:ml-0" onClick={() => setAdding(true)}>
              <PlusIcon data-icon="inline-start" /> Thêm khoản nợ
            </Button>
          )}
          {activeTab === "receivable" && (
            <Button type="button" size="lg" className="shrink-0 rounded-xl shadow-sm shadow-primary/20" onClick={() => setAddingReceivable(true)}>
              <PlusIcon data-icon="inline-start" /> Thêm khoản cho vay
            </Button>
          )}
          </div>
      </header>
        <TabsContent value="payable">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card p-3 shadow-xs">
            <div className="flex flex-wrap gap-1 rounded-lg bg-muted/60 p-1" role="group" aria-label="Lọc theo loại khoản nợ">
              {([
                { value: "ALL", label: "Tất cả" },
                { value: "FRIENDS", label: "Bạn bè" },
                { value: "BANK", label: "Ngân hàng" },
                { value: "CREDIT", label: "Tín dụng" },
                { value: "OTHER", label: "Khác" },
              ] as const).map(({ value, label }) => (
                <Button key={value} type="button" size="sm" className="rounded-md" variant={typeFilter === value ? "default" : "ghost"}
                  aria-pressed={typeFilter === value} onClick={() => { setTypeFilter(value); setPage(1); }}>
                  {label}
                </Button>
              ))}
            </div>
            <div className="relative w-full sm:w-72">
              <MagnifyingGlassIcon aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input aria-label="Tìm khoản nợ hoặc bên cho vay" placeholder="Tìm khoản nợ, bên cho vay…" value={search}
                onChange={(event) => { setSearch(event.target.value); setPage(1); }} className="rounded-lg bg-muted/30 pl-9" />
            </div>
          </div>
          <div>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-bold text-foreground">{activeTab === "paid" ? "Khoản nợ đã tất toán" : "Khoản cần trả"}</h2>
              {filteredDebts && <span className="text-xs text-muted-foreground">{filteredDebts.length} khoản</span>}
            </div>
            {!filteredDebts ? (
              <div className="p-4"><LoadMessage error={loadError} retry={refresh} /></div>
            ) : filteredDebts.length ? (
              <>
                <ul className={cn(activeTab === "paid" ? "overflow-hidden rounded-xl border border-border bg-card divide-y divide-border" : "grid gap-4 md:grid-cols-2 xl:grid-cols-3")}>
                  {visibleDebts?.map((debt) => {
                    if (activeTab === "paid") return <li key={debt.id} className="flex flex-wrap items-center gap-3 p-4 sm:flex-nowrap">
                      <button type="button" onClick={() => setSelectedId(debt.id)} className="flex min-w-0 flex-1 items-center gap-3 rounded-lg text-left hover:bg-muted/50 focus-visible:outline-2 focus-visible:outline-ring">
                        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary"><ReceiptIcon className="size-5" aria-hidden="true" /></span>
                        <span className="min-w-0 flex-1"><strong className="block break-words text-sm">{debt.name}</strong><span className="mt-1 block text-xs text-muted-foreground">{debt.lenderName}</span></span>
                        <span className="text-right"><strong className="block text-sm tabular-nums">{money(debt.remainingAmount)}</strong><Badge variant="secondary">Đã tất toán</Badge></span>
                      </button>
                      <NativeSelect className="debt-group-select" aria-label={"Nhóm khoản nợ " + debt.name} value={groups[debt.id] ?? (debt.type === "CREDIT_LINE" ? "CREDIT" : "OTHER")} onChange={(event) => changeGroup(debt.id, event.target.value as DebtGroup)}>{Object.entries(groupLabels).map(([value, label]) => <NativeSelectOption key={value} value={value}>{label}</NativeSelectOption>)}</NativeSelect>
                    </li>;
                    const progress = debt.principalAmount > 0 ? Math.min(100, Math.max(0, debt.remainingAmount / debt.principalAmount * 100)) : 0;
                    const percent = new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 1 }).format(progress);
                    return <li key={debt.id} className="min-w-0 overflow-hidden rounded-xl border border-border bg-card shadow-xs">
                      <button type="button" onClick={() => setSelectedId(debt.id)} aria-label={"Xem chi tiết khoản nợ " + debt.name} className="grid w-full gap-4 p-4 text-left transition-colors hover:bg-muted/30 focus-visible:outline-2 focus-visible:outline-ring motion-reduce:transition-none">
                        <span className="flex min-w-0 items-center gap-3"><span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary text-primary-foreground"><ReceiptIcon className="size-5" aria-hidden="true" /></span><span className="min-w-0 flex-1"><strong className="block break-words text-sm">{debt.name}</strong><span className="mt-1 block break-words text-xs text-muted-foreground">{debt.lenderName}</span></span><Badge className="rounded-full" variant={statusVariant[debt.status]}>{statusLabel[debt.status]}</Badge></span>
                        <span className="grid grid-cols-2 overflow-hidden rounded-lg border border-border text-xs"><span className="bg-muted/60 p-2 text-muted-foreground">Còn phải trả</span><span className="bg-muted/60 p-2 text-right text-muted-foreground">{debt.type === "CREDIT_LINE" ? "Hạn mức" : "Tiền gốc"}</span><strong className="p-2 tabular-nums">{money(debt.remainingAmount)}</strong><strong className="p-2 text-right tabular-nums">{money(debt.principalAmount)}</strong></span>
                        <span className="grid gap-2"><Progress.Root value={progress} aria-label={"Tỷ lệ dư nợ " + debt.name} aria-valuetext={percent + "% số gốc hoặc hạn mức"} render={<span />} className="block w-full"><Progress.Track render={<span />} className="block h-2 overflow-hidden rounded-full bg-muted"><Progress.Indicator render={<span />} className="block h-full rounded-full bg-primary" /></Progress.Track></Progress.Root><span className="flex justify-between gap-2 text-xs text-muted-foreground"><span className="font-semibold text-foreground">{percent}% dư nợ</span><span>{debt.dueDate ? "Hạn " + shortDate(debt.dueDate) : "Không thời hạn"}</span></span></span>
                      </button>
                      <div className="flex items-center justify-between gap-2 border-t border-border px-4 py-3"><span className="text-xs text-muted-foreground">Nhóm khoản nợ</span><NativeSelect className="debt-group-select" aria-label={"Nhóm khoản nợ " + debt.name} value={groups[debt.id] ?? (debt.type === "CREDIT_LINE" ? "CREDIT" : "OTHER")} onChange={(event) => changeGroup(debt.id, event.target.value as DebtGroup)}>{Object.entries(groupLabels).map(([value, label]) => <NativeSelectOption key={value} value={value}>{label}</NativeSelectOption>)}</NativeSelect></div>
                    </li>;
                  })}
                </ul>
                {pageCount > 1 && (
                  <nav aria-label="Phân trang khoản nợ" className="mt-4 flex flex-wrap items-center justify-between gap-3">
                    <span className="text-xs text-muted-foreground" aria-live="polite">Trang {currentPage} / {pageCount}</span>
                    <div className="flex gap-2">
                      <Button variant="outline" disabled={currentPage === 1} onClick={() => setPage(currentPage - 1)}>Trước</Button>
                      <Button variant="outline" disabled={currentPage === pageCount} onClick={() => setPage(currentPage + 1)}>Sau</Button>
                    </div>
                  </nav>
                )}
              </>
            ) : (
              <Empty><EmptyHeader><ReceiptIcon aria-hidden="true" className="mx-auto size-6 text-muted-foreground" />
                <EmptyTitle>{search.trim() || typeFilter !== "ALL" ? "Không tìm thấy khoản nợ phù hợp." : activeTab === "paid" ? "Chưa có khoản nợ đã tất toán." : "Chưa có khoản cần trả."}</EmptyTitle>
              </EmptyHeader></Empty>
            )}
          </div>
        </TabsContent>
        <TabsContent value="receivable">
          {receivableError && receivables && <div role="alert" className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive"><span>{receivableError} Dữ liệu đang hiển thị có thể chưa được cập nhật.</span><Button variant="outline" size="sm" onClick={() => { if (ownerId) void loadReceivables(ownerId); }}>Thử lại</Button></div>}
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card p-3 shadow-xs">
            <div className="flex flex-wrap gap-1 rounded-lg bg-muted/60 p-1" role="group" aria-label="Lọc trạng thái khoản cho vay">
              <Highlight value={receivableStatus} controlledItems click={false} className="inset-0 rounded-md bg-primary">
                {([{ value: "ALL", label: "Tất cả" }, { value: "ACTIVE", label: "Đang thu" }, { value: "OVERDUE", label: "Quá hạn" }] as const).map((filter) => <HighlightItem key={filter.value} value={filter.value} asChild><Button size="sm" variant="ghost" className={cn(receivableStatus === filter.value && "text-primary-foreground hover:bg-transparent hover:text-primary-foreground")} aria-pressed={receivableStatus === filter.value} onClick={() => { setReceivableStatus(filter.value); setReceivablePage(1); }}>{filter.label}</Button></HighlightItem>)}
              </Highlight>
            </div>
            <div className="relative w-full sm:w-72"><MagnifyingGlassIcon aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" /><Input aria-label="Tìm khoản cho vay hoặc người vay" placeholder="Tìm khoản cho vay, người vay…" value={receivableSearch} onChange={(event) => { setReceivableSearch(event.target.value); setReceivablePage(1); }} className="rounded-lg bg-muted/30 pl-9" /></div>
          </div>
          <div>
            <div className="mb-4 flex items-center justify-between"><h2 className="text-base font-bold">Khoản cho vay</h2>{filteredReceivables && <span className="text-xs text-muted-foreground">{filteredReceivables.length} khoản</span>}</div>
            {!filteredReceivables ? <div className="p-4"><LoadMessage error={receivableError} retry={() => { if (ownerId) void loadReceivables(ownerId); }} /></div> : filteredReceivables.length ? <>
              <ul className={cn(receivableStatus === "PAID" ? "overflow-hidden rounded-xl border border-border bg-card divide-y divide-border" : "grid gap-4 md:grid-cols-2 xl:grid-cols-3")}>{visibleReceivables?.map((item) => {
                if (receivableStatus === "PAID") return <li key={item.id}><button type="button" onClick={() => setSelectedReceivableId(item.id)} className="flex w-full items-center gap-3 p-4 text-left hover:bg-muted/50 focus-visible:outline-2 focus-visible:outline-ring">
                  <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-success/10 text-success"><ReceiptIcon className="size-5" aria-hidden="true" /></span>
                  <span className="min-w-0 flex-1"><strong className="block break-words text-sm">{item.name}</strong><span className="mt-1 block text-xs text-muted-foreground">{item.borrowerName}</span></span>
                  <span className="text-right"><strong className="block text-sm tabular-nums">{money(item.principalAmount)}</strong><Badge variant="secondary">Đã thu đủ</Badge></span>
                </button></li>;
                const received = Math.max(0, item.principalAmount - item.remainingAmount);
                const progress = item.principalAmount > 0 ? Math.min(100, Math.max(0, received / item.principalAmount * 100)) : 0;
                const percentage = new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 1 }).format(progress);
                return <li key={item.id} className="min-w-0 rounded-xl border border-border bg-card shadow-xs"><button type="button" onClick={() => setSelectedReceivableId(item.id)} aria-label={"Xem chi tiết khoản cho vay " + item.name} className="grid w-full gap-4 rounded-xl p-4 text-left transition-colors hover:bg-muted/30 focus-visible:outline-2 focus-visible:outline-ring motion-reduce:transition-none">
                <span className="flex min-w-0 items-center gap-3"><span className="grid size-10 shrink-0 place-items-center rounded-xl bg-success text-success-foreground"><ReceiptIcon className="size-5" aria-hidden="true" /></span><span className="min-w-0 flex-1"><strong className="block break-words text-sm">{item.name}</strong><span className="mt-1 block text-xs text-muted-foreground">{item.borrowerName}</span></span><Badge className="rounded-full" variant={statusVariant[item.status]}>{item.status === "PAID" ? "Đã thu đủ" : item.status === "OVERDUE" ? "Quá hạn" : "Còn phải thu"}</Badge></span>
                <span className="grid grid-cols-2 overflow-hidden rounded-lg border border-border text-xs"><span className="bg-muted/60 p-2 text-muted-foreground">Đã thu hồi</span><span className="bg-muted/60 p-2 text-right text-muted-foreground">Tổng cho vay</span><strong className="p-2 tabular-nums text-success">{money(received)}</strong><strong className="p-2 text-right tabular-nums">{money(item.principalAmount)}</strong></span>
                <span className="grid gap-2"><Progress.Root value={progress} aria-label={"Tiến độ thu hồi " + item.name} aria-valuetext={percentage + "%"} render={<span />} className="block w-full"><Progress.Track render={<span />} className="block h-2 overflow-hidden rounded-full bg-muted"><Progress.Indicator render={<span />} className="block h-full rounded-full bg-success" /></Progress.Track></Progress.Root><span className="flex justify-between gap-2 text-xs text-muted-foreground"><span className="font-semibold text-foreground">{percentage}% đã thu</span><span>{item.dueDate ? "Hạn " + shortDate(item.dueDate) : "Không thời hạn"}</span></span></span>
                <span className="flex justify-between gap-2 border-t border-border pt-3 text-xs"><span className="text-muted-foreground">Còn phải thu</span><strong className="tabular-nums">{money(item.remainingAmount)}</strong></span>
              </button></li>; })}</ul>
              {receivablePageCount > 1 && <nav aria-label="Phân trang khoản cho vay" className="mt-4 flex items-center justify-between gap-2"><span className="text-xs text-muted-foreground">Trang {currentReceivablePage} / {receivablePageCount}</span><div className="flex gap-2"><Button variant="outline" disabled={currentReceivablePage === 1} onClick={() => setReceivablePage(currentReceivablePage - 1)}>Trước</Button><Button variant="outline" disabled={currentReceivablePage === receivablePageCount} onClick={() => setReceivablePage(currentReceivablePage + 1)}>Sau</Button></div></nav>}
            </> : <Empty><EmptyHeader><ReceiptIcon aria-hidden="true" className="mx-auto size-6 text-muted-foreground" /><EmptyTitle>{receivableSearch || receivableStatus !== "ALL" ? "Không tìm thấy khoản cho vay phù hợp." : "Chưa có khoản cho vay."}</EmptyTitle></EmptyHeader></Empty>}
          </div>
        </TabsContent>
        <TabsContent value="paid">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card p-3 shadow-xs">
            <div className="flex flex-wrap gap-1 rounded-lg bg-muted/60 p-1" role="group" aria-label="Lọc khoản đã hoàn tất">
              <Highlight value={completedFilter} controlledItems click={false} className="inset-0 rounded-lg bg-primary">
                {([{ value: "all", label: "Tất cả" }, { value: "debt", label: "Đã trả" }, { value: "receivable", label: "Đã thu đủ" }] as const).map((filter) => <HighlightItem key={filter.value} value={filter.value} asChild><Button size="sm" variant="ghost" className={cn("rounded-lg", completedFilter === filter.value && "text-primary-foreground hover:bg-transparent hover:text-primary-foreground")} aria-pressed={completedFilter === filter.value} onClick={() => { setCompletedFilter(filter.value); setCompletedPage(1); }}>{filter.label}</Button></HighlightItem>)}
              </Highlight>
            </div>
            <div className="relative w-full sm:w-72"><MagnifyingGlassIcon aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" /><Input aria-label="Tìm khoản đã hoàn tất" placeholder="Tìm khoản nợ, người liên quan…" value={completedSearch} onChange={(event) => { setCompletedSearch(event.target.value); setCompletedPage(1); }} className="rounded-lg bg-muted/30 pl-9" /></div>
          </div>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2"><div><h2 className="text-base font-bold">Khoản đã hoàn tất</h2><p className="mt-1 text-xs text-muted-foreground">Các khoản đã trả hết hoặc thu hồi đủ.</p></div><span className="text-xs text-muted-foreground">{completedItems.length} khoản</span></div>
          {((completedFilter !== "receivable" && !debts) || (completedFilter !== "debt" && !receivables)) ? <LoadMessage error={(completedFilter !== "receivable" ? loadError : undefined) || (completedFilter !== "debt" ? receivableError : undefined)} retry={() => { if (ownerId) { if (completedFilter !== "receivable") void loadDebts(ownerId); if (completedFilter !== "debt") void loadReceivables(ownerId); } }} loadingText="Đang tải khoản đã hoàn tất…" /> : completedItems.length ? <>
            <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-card">
              {visibleCompleted.map((item) => <li key={item.kind + item.id}><button type="button" onClick={() => item.kind === "debt" ? setSelectedId(item.id) : setSelectedReceivableId(item.id)} aria-label={`Xem chi tiết ${item.name}`} className="flex w-full items-center gap-3 p-4 text-left transition-colors hover:bg-muted/40 focus-visible:outline-2 focus-visible:outline-ring motion-reduce:transition-none">
                <span className={cn("grid size-10 shrink-0 place-items-center rounded-xl", item.kind === "debt" ? "bg-primary/10 text-primary" : "bg-success/10 text-success")}><ReceiptIcon className="size-5" aria-hidden="true" /></span>
                <span className="min-w-0 flex-1"><strong className="block break-words text-sm">{item.name}</strong><span className="mt-1 block break-words text-xs text-muted-foreground">{item.person}</span></span>
                <span className="grid shrink-0 justify-items-end gap-1 text-right"><span className="text-xs text-muted-foreground">{item.kind === "debt" ? "Tiền gốc / hạn mức" : "Tổng cho vay"}</span><strong className="text-sm tabular-nums">{money(item.amount)}</strong><Badge className="rounded-full" variant="outline">{item.kind === "debt" ? "Đã trả" : "Đã thu đủ"}</Badge></span>
              </button></li>)}
            </ul>
            {completedPageCount > 1 && <nav aria-label="Phân trang khoản đã hoàn tất" className="mt-4 flex items-center justify-between gap-2"><span className="text-xs text-muted-foreground">Trang {currentCompletedPage} / {completedPageCount}</span><div className="flex gap-2"><Button variant="outline" disabled={currentCompletedPage === 1} onClick={() => setCompletedPage(currentCompletedPage - 1)}>Trước</Button><Button variant="outline" disabled={currentCompletedPage === completedPageCount} onClick={() => setCompletedPage(currentCompletedPage + 1)}>Sau</Button></div></nav>}
          </> : <Empty><EmptyHeader><ReceiptIcon aria-hidden="true" className="mx-auto size-6 text-muted-foreground" /><EmptyTitle>{completedSearch ? "Không tìm thấy khoản phù hợp." : "Chưa có khoản đã hoàn tất."}</EmptyTitle></EmptyHeader></Empty>}
        </TabsContent>
      </Tabs>
      {adding && ownerId && <NewDebtDialog ownerId={ownerId} close={() => setAdding(false)} />}
      {addingReceivable && ownerId && <NewReceivableDialog ownerId={ownerId} close={() => setAddingReceivable(false)} />}
      {selectedReceivableId && ownerId && <ReceivableDetailDialog key={selectedReceivableId} ownerId={ownerId} id={selectedReceivableId} close={() => setSelectedReceivableId(undefined)} />}
      {selectedId && ownerId && <DebtDetailDialog key={selectedId} ownerId={ownerId} id={selectedId} close={() => setSelectedId(undefined)} />}
    </section>
  );
}
