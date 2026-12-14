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
const tabTriggerClass = "h-10 min-w-0 rounded-lg px-1 text-center leading-tight whitespace-normal data-active:bg-primary data-active:text-primary-foreground sm:px-3 dark:data-active:border-transparent dark:data-active:bg-primary dark:data-active:text-primary-foreground";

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
  const activeCount = unpaidDebts?.filter((debt) => debt.status === "ACTIVE").length;
  const paidDebts = debts?.filter((debt) => debt.status === "PAID");
  const overdueCount = debts?.filter((debt) => debt.status === "OVERDUE").length;
  const remaining = debts?.reduce((sum, debt) => sum + debt.remainingAmount, 0);
  const keyword = search.trim().toLocaleLowerCase("vi");
  const filteredDebts = unpaidDebts?.filter((debt) =>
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
  const showingReceivables = activeTab === "receivable";
  const summaryTotal = showingReceivables ? receivableTotal : remaining;
  const summaryError = showingReceivables ? receivableError : loadError;
  const summaryActive = showingReceivables ? receivables?.filter((item) => item.status !== "PAID").length : activeCount;
  const summaryOverdue = showingReceivables ? receivables?.filter((item) => item.status === "OVERDUE").length : overdueCount;
  const completedKeyword = completedSearch.trim().toLocaleLowerCase("vi");
  const completedItems = [
    ...(completedFilter !== "receivable" ? (paidDebts ?? []).map((item) => ({ kind: "debt" as const, id: item.id, name: item.name, person: item.lenderName, amount: item.principalAmount })) : []),
    ...(completedFilter !== "debt" ? (receivables ?? []).filter((item) => item.status === "PAID").map((item) => ({ kind: "receivable" as const, id: item.id, name: item.name, person: item.borrowerName, amount: item.principalAmount })) : []),
  ].filter((item) => item.name.toLocaleLowerCase("vi").includes(completedKeyword) || item.person.toLocaleLowerCase("vi").includes(completedKeyword));
  const completedPageCount = Math.max(1, Math.ceil(completedItems.length / PAGE_SIZE));
  const currentCompletedPage = Math.min(completedPage, completedPageCount);
  const visibleCompleted = completedItems.slice((currentCompletedPage - 1) * PAGE_SIZE, currentCompletedPage * PAGE_SIZE);

  return (
    <section className="min-w-0" aria-labelledby="debt-ledger-heading">
      <Tabs value={activeTab} onValueChange={(value) => { setActiveTab(value); setPage(1); }} className="min-w-0 gap-3 md:gap-4">
        <header className="flex items-center justify-between gap-2">
          <h1 id="debt-ledger-heading" className="text-2xl font-bold tracking-tight text-foreground">Sổ nợ</h1>
          {activeTab === "payable" && (
            <Button type="button" className="h-10 shrink-0 rounded-lg px-3" onClick={() => setAdding(true)}>
              <PlusIcon data-icon="inline-start" aria-hidden="true" /> Thêm khoản nợ
            </Button>
          )}
          {activeTab === "receivable" && (
            <Button type="button" className="h-10 shrink-0 rounded-lg px-3" onClick={() => setAddingReceivable(true)}>
              <PlusIcon data-icon="inline-start" aria-hidden="true" /> Thêm khoản cho vay
            </Button>
          )}
        </header>
        <TabsList aria-label="Loại khoản nợ" className="w-full min-w-0 gap-1 rounded-xl border border-border bg-muted p-0.5 group-data-horizontal/tabs:h-12 md:w-fit">
          <TabsTrigger value="payable" className={tabTriggerClass}>Bạn cần trả</TabsTrigger>
          <TabsTrigger value="paid" className={tabTriggerClass}>Đã tất toán</TabsTrigger>
          <TabsTrigger value="receivable" className={tabTriggerClass}>Người khác cần trả</TabsTrigger>
        </TabsList>
        {activeTab !== "paid" && (
            <dl aria-label={showingReceivables ? "Tổng quan khoản cho vay" : "Tổng quan dư nợ"} className="grid min-w-0 grid-cols-4 overflow-hidden rounded-xl border border-border bg-card md:grid-cols-3">
              <div className="col-span-2 min-w-0 border-r border-border bg-muted/50 px-2.5 py-2.5 md:col-span-1 md:px-3">
                <dt className="text-xs font-medium text-muted-foreground">{showingReceivables ? "Tổng còn phải thu" : "Tổng dư nợ"}</dt>
                <dd className="mt-0.5 text-xl font-bold wrap-anywhere text-foreground tabular-nums">
                  {summaryTotal === undefined ? (summaryError ? "Chưa tải được" : "Đang tải…") : money(summaryTotal)}
                </dd>
              </div>
              <div className="min-w-0 border-r border-border px-1.5 py-2.5 text-center md:px-3 md:text-left">
                <dt className="text-xs text-muted-foreground md:flex md:items-center md:gap-1"><ClockIcon className="hidden size-4 shrink-0 text-primary md:block" aria-hidden="true" /> {showingReceivables ? "Còn phải thu" : "Đang trả"}</dt>
                <dd className="mt-0.5 text-lg font-bold text-foreground tabular-nums">{summaryActive ?? "—"}</dd>
              </div>
              <div className="min-w-0 px-1.5 py-2.5 text-center md:px-3 md:text-left">
                <dt className="text-xs text-muted-foreground md:flex md:items-center md:gap-1"><WarningCircleIcon className="hidden size-4 shrink-0 text-destructive md:block" aria-hidden="true" /> Quá hạn</dt>
                <dd className={`mt-0.5 text-lg font-bold tabular-nums ${summaryOverdue ? "text-destructive" : "text-foreground"}`}>{summaryOverdue ?? "—"}</dd>
              </div>
            </dl>
        )}
        <TabsContent value="payable" className="min-w-0 space-y-2 md:space-y-4">
          <div className="flex min-w-0 flex-col justify-between gap-2 rounded-xl border border-border bg-card p-2 lg:flex-row lg:items-center">
            <div className="grid grid-cols-5 gap-0.5 rounded-lg bg-muted p-0.5 lg:flex lg:p-1" role="group" aria-label="Lọc theo loại khoản nợ">
              {([
                { value: "ALL", label: "Tất cả" },
                { value: "FRIENDS", label: "Bạn bè" },
                { value: "BANK", label: "Ngân hàng" },
                { value: "CREDIT", label: "Tín dụng" },
                { value: "OTHER", label: "Khác" },
              ] as const).map(({ value, label }) => (
                <Button key={value} type="button" size="sm" className="h-9 min-w-0 rounded-md px-0.5 text-center leading-tight whitespace-normal lg:px-3" variant={typeFilter === value ? "default" : "ghost"}
                  aria-pressed={typeFilter === value} onClick={() => { setTypeFilter(value); setPage(1); }}>
                  {label}
                </Button>
              ))}
            </div>
            <div className="relative w-full min-w-0 lg:w-72">
              <MagnifyingGlassIcon aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input aria-label="Tìm khoản nợ hoặc bên cho vay" placeholder="Tìm khoản nợ, bên cho vay…" value={search}
                onChange={(event) => { setSearch(event.target.value); setPage(1); }} className="h-9 rounded-lg bg-muted/30 pl-9" />
            </div>
          </div>
          <div className="overflow-hidden rounded-xl border border-border bg-card shadow-xs">
            <div className="debt-list-heading flex items-center justify-between gap-2 border-b border-border px-3 py-2.5 md:px-4">
              <h2 className="text-sm font-semibold text-foreground">Khoản cần trả</h2>
              {filteredDebts && <span className="text-xs text-muted-foreground">{filteredDebts.length} khoản</span>}
            </div>
            {!filteredDebts ? (
              <div className="p-4"><LoadMessage error={loadError} retry={refresh} /></div>
            ) : filteredDebts.length ? (
              <>
                <ul className="divide-y divide-border">
                  {visibleDebts?.map((debt) => {
                    const progress = debt.principalAmount > 0
                      ? Math.min(100, Math.max(0, debt.remainingAmount / debt.principalAmount * 100))
                      : 0;
                    const percent = progress.toLocaleString("vi-VN", { maximumFractionDigits: 1 });
                    return (
                    <li key={debt.id} className="grid min-w-0 gap-2 px-3 py-3 md:px-4 lg:grid-cols-5 lg:items-center lg:gap-4">
                      <button type="button" onClick={() => setSelectedId(debt.id)}
                        aria-label={`Xem chi tiết khoản nợ ${debt.name}`}
                        className="grid w-full min-w-0 grid-cols-5 items-start gap-2 rounded-lg text-left hover:bg-muted/50 focus-visible:outline-2 focus-visible:outline-ring lg:col-span-3">
                        <span className="col-span-3 flex min-w-0 items-start gap-2">
                          <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary" aria-hidden="true"><ReceiptIcon className="size-4" /></span>
                          <span className="min-w-0">
                            <strong className="block text-sm wrap-anywhere text-foreground">{debt.name}</strong>
                            <span className="mt-0.5 block text-xs wrap-anywhere text-muted-foreground">{debt.lenderName}</span>
                          </span>
                        </span>
                        <span className="col-span-2 grid min-w-0 justify-items-end gap-1 text-right">
                          <strong className="text-sm wrap-anywhere text-foreground tabular-nums">{money(debt.remainingAmount)}</strong>
                          <Badge className="h-auto max-w-full rounded-full text-right whitespace-normal" variant={statusVariant[debt.status]}>{statusLabel[debt.status]}</Badge>
                        </span>
                        <Progress.Root value={progress} aria-label={`Tỷ lệ dư nợ ${debt.name}`} aria-valuetext={`${percent}% số gốc hoặc hạn mức`} render={<span />} className="col-span-full flex items-center gap-2">
                          <Progress.Track render={<span />} className="block h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
                            <Progress.Indicator render={<span />} className="block h-full rounded-full bg-primary" />
                          </Progress.Track>
                          <span className="text-xs text-muted-foreground">{percent}% dư nợ</span>
                        </Progress.Root>
                      </button>
                      <div className="flex min-w-0 items-center justify-between gap-2 lg:col-span-2">
                        <span className="min-w-0 text-xs wrap-anywhere text-muted-foreground">
                          {debt.dueDate ? "Hạn " + shortDate(debt.dueDate) : "Không thời hạn"}
                          {debt.remainingAmount > 0 && debt.monthlyPayment != null && (
                            <span className="block font-medium text-foreground tabular-nums">{money(debt.monthlyPayment)}/tháng</span>
                          )}
                        </span>
                        <NativeSelect className="debt-group-select shrink-0 [&>select]:h-9" aria-label={"Nhóm khoản nợ " + debt.name} value={groups[debt.id] ?? (debt.type === "CREDIT_LINE" ? "CREDIT" : "OTHER")}
                          onChange={(event) => changeGroup(debt.id, event.target.value as DebtGroup)}>
                          {Object.entries(groupLabels).map(([value, label]) => <NativeSelectOption key={value} value={value}>{label}</NativeSelectOption>)}
                        </NativeSelect>
                      </div>
                    </li>
                    );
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
                <EmptyTitle>{search.trim() || typeFilter !== "ALL" ? "Không tìm thấy khoản nợ phù hợp." : "Chưa có khoản cần trả."}</EmptyTitle>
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
